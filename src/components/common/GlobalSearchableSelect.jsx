// src/components/common/GlobalSearchableSelect.jsx
// Global enhancer: otomatis mengubah SEMUA <select> di seluruh halaman & modal menjadi dropdown dengan live search.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Check } from 'lucide-react';

function readOptionsFromSelect(selectEl) {
  if (!selectEl) return [];
  return Array.from(selectEl.options || []).map((opt, index) => ({
    index,
    value: opt.value,
    label: opt.textContent || opt.label || opt.value,
    disabled: Boolean(opt.disabled),
    group:
      opt.parentElement && opt.parentElement.tagName === 'OPTGROUP'
        ? opt.parentElement.label || ''
        : '',
  }));
}

function setNativeSelectValue(selectEl, newValue) {
  if (!selectEl) return;
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLSelectElement.prototype,
    'value',
  );
  if (descriptor && descriptor.set) {
    descriptor.set.call(selectEl, newValue);
  } else {
    selectEl.value = newValue;
  }
  selectEl.dispatchEvent(new Event('input', { bubbles: true }));
  selectEl.dispatchEvent(new Event('change', { bubbles: true }));
}

export default function GlobalSearchableSelect() {
  const [activeSelect, setActiveSelect] = useState(null);
  const [options, setOptions] = useState([]);
  const [selectedValue, setSelectedValue] = useState('');
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    width: 220,
    openUp: false,
  });

  const activeSelectRef = useRef(null);
  const popoverRef = useRef(null);
  const searchInputRef = useRef(null);

  const closeDropdown = () => {
    activeSelectRef.current = null;
    setActiveSelect(null);
    setQuery('');
  };

  const computeCoords = (selectEl) => {
    const rect = selectEl.getBoundingClientRect();
    const estimatedHeight = 270;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left,
      width,
      openUp,
    });
  };

  const openForSelect = (selectEl) => {
    if (!selectEl || selectEl.disabled || selectEl.multiple) return;
    if (selectEl.dataset?.noSearch === 'true') return;

    // Toggle tutup jika klik select yang sama
    if (activeSelectRef.current === selectEl) {
      closeDropdown();
      return;
    }

    const opts = readOptionsFromSelect(selectEl);
    if (opts.length === 0) return;

    activeSelectRef.current = selectEl;
    setActiveSelect(selectEl);
    setOptions(opts);
    setSelectedValue(selectEl.value);
    setQuery('');
    const curIdx = Math.max(
      0,
      opts.findIndex((o) => o.value === selectEl.value),
    );
    setHighlightIdx(curIdx);
    computeCoords(selectEl);
  };

  useEffect(() => {
    const handleMouseDown = (e) => {
      const target = e.target;
      if (popoverRef.current && popoverRef.current.contains(target)) {
        return;
      }

      const selectEl =
        target && target.tagName === 'SELECT'
          ? target
          : target?.closest?.('select');

      if (selectEl && !selectEl.disabled && !selectEl.multiple && selectEl.dataset?.noSearch !== 'true') {
        e.preventDefault();
        openForSelect(selectEl);
        return;
      }

      if (activeSelectRef.current) {
        closeDropdown();
      }
    };

    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      if (
        !activeSelectRef.current &&
        activeEl &&
        activeEl.tagName === 'SELECT' &&
        !activeEl.disabled &&
        !activeEl.multiple &&
        activeEl.dataset?.noSearch !== 'true' &&
        (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')
      ) {
        e.preventDefault();
        openForSelect(activeEl);
      } else if (e.key === 'Escape' && activeSelectRef.current) {
        e.preventDefault();
        const prev = activeSelectRef.current;
        closeDropdown();
        prev?.focus?.();
      }
    };

    const handleResizeOrScroll = (e) => {
      if (!activeSelectRef.current) return;
      if (popoverRef.current && popoverRef.current.contains(e.target)) return;
      if (!document.body.contains(activeSelectRef.current)) {
        closeDropdown();
        return;
      }
      computeCoords(activeSelectRef.current);
    };

    const handleClick = (e) => {
      const target = e.target;
      if (popoverRef.current && popoverRef.current.contains(target)) return;
      const selectEl =
        target && target.tagName === 'SELECT'
          ? target
          : target?.closest?.('select');
      if (selectEl && !selectEl.disabled && !selectEl.multiple && selectEl.dataset?.noSearch !== 'true') {
        e.preventDefault();
      }
    };

    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
    };
  }, []);

  useEffect(() => {
    if (activeSelect && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [activeSelect]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        opt.group.toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query]);

  const handleSelectOption = (opt) => {
    if (!opt || opt.disabled || !activeSelectRef.current) return;
    const selectEl = activeSelectRef.current;
    setNativeSelectValue(selectEl, opt.value);
    closeDropdown();
    selectEl.focus?.();
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length,
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightIdx];
      if (target && !target.disabled) {
        handleSelectOption(target);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const prev = activeSelectRef.current;
      closeDropdown();
      prev?.focus?.();
    }
  };

  if (!activeSelect) return null;

  return (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        top: coords.openUp ? undefined : `${coords.top}px`,
        bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        zIndex: 999999,
      }}
      className="bg-white rounded-xl shadow-2xl border border-slate-300 p-1.5 space-y-1.5 font-sans text-xs animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder="Cari pilihan..."
          className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#0284c7] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Daftar Pilihan */}
      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-100">
        {filteredOptions.length === 0 ? (
          <div className="py-4 text-center text-[11px] text-slate-400">
            Pilihan tidak ditemukan
          </div>
        ) : (
          filteredOptions.map((opt, idx) => {
            const isSelected = opt.value === selectedValue;
            const isHighlighted = idx === highlightIdx;
            return (
              <button
                key={`${opt.index}-${opt.value}`}
                type="button"
                disabled={opt.disabled}
                onMouseEnter={() => setHighlightIdx(idx)}
                onClick={() => handleSelectOption(opt)}
                className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors ${
                  opt.disabled
                    ? 'text-slate-300 bg-slate-50 cursor-not-allowed'
                    : isSelected
                      ? 'bg-sky-50 text-[#0369a1] font-bold cursor-pointer'
                      : isHighlighted
                        ? 'bg-slate-100 text-slate-900 cursor-pointer'
                        : 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                }`}
              >
                <span className="truncate leading-snug">
                  {opt.group ? (
                    <span className="text-[10px] text-slate-400 mr-1">
                      [{opt.group}]
                    </span>
                  ) : null}
                  {opt.label}
                </span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
