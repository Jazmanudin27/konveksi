// src/components/common/GlobalDatePicker.jsx
// Global enhancer: mengganti popup datepicker bawaan browser pada SEMUA <input type="date">
// dengan kalender modern berbahasa Indonesia (bisa pilih bulan/tahun, tombol Hari Ini, dll).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react';

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function parseIsoDate(str) {
  if (!str || typeof str !== 'string') return null;
  const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(y, mo, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
  return dt;
}

function toIsoDate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function setNativeInputValue(inputEl, newValue) {
  if (!inputEl) return;
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  );
  if (descriptor && descriptor.set) {
    descriptor.set.call(inputEl, newValue);
  } else {
    inputEl.value = newValue;
  }
  inputEl.dispatchEvent(new Event('input', { bubbles: true }));
  inputEl.dispatchEvent(new Event('change', { bubbles: true }));
}

export default function GlobalDatePicker() {
  const [activeInput, setActiveInput] = useState(null);
  const [selectedIso, setSelectedIso] = useState('');
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  const [mode, setMode] = useState('days'); // 'days' | 'months' | 'years'
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });

  const activeInputRef = useRef(null);
  const popoverRef = useRef(null);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  const closePicker = () => {
    activeInputRef.current = null;
    setActiveInput(null);
    setMode('days');
  };

  const computeCoords = (inputEl) => {
    const rect = inputEl.getBoundingClientRect();
    const popW = 280;
    const popH = 315;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popH && rect.top > spaceBelow;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - popW - 8));
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  const openForInput = (inputEl) => {
    if (!inputEl || inputEl.disabled || inputEl.readOnly) return;
    if (inputEl.dataset?.nativeDate === 'true') return;

    if (activeInputRef.current === inputEl) {
      closePicker();
      return;
    }

    const parsed = parseIsoDate(inputEl.value) || new Date();
    activeInputRef.current = inputEl;
    setActiveInput(inputEl);
    setSelectedIso(inputEl.value || '');
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
    setMode('days');
    computeCoords(inputEl);
  };

  useEffect(() => {
    const handleMouseDown = (e) => {
      const target = e.target;
      if (popoverRef.current && popoverRef.current.contains(target)) {
        return;
      }

      const inputEl =
        target && target.tagName === 'INPUT' && target.type === 'date'
          ? target
          : null;

      if (inputEl && !inputEl.disabled && !inputEl.readOnly && inputEl.dataset?.nativeDate !== 'true') {
        e.preventDefault();
        openForInput(inputEl);
        return;
      }

      if (activeInputRef.current) {
        closePicker();
      }
    };

    const handleClick = (e) => {
      const target = e.target;
      if (popoverRef.current && popoverRef.current.contains(target)) return;
      if (
        target &&
        target.tagName === 'INPUT' &&
        target.type === 'date' &&
        !target.disabled &&
        !target.readOnly &&
        target.dataset?.nativeDate !== 'true'
      ) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && activeInputRef.current) {
        e.preventDefault();
        closePicker();
      }
    };

    const handleReposition = (e) => {
      if (!activeInputRef.current) return;
      if (popoverRef.current && popoverRef.current.contains(e.target)) return;
      if (!document.body.contains(activeInputRef.current)) {
        closePicker();
        return;
      }
      computeCoords(activeInputRef.current);
    };

    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, []);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Senin = 0 .. Minggu = 6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const dt = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({ dt, iso: toIsoDate(dt), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ dt, iso: toIsoDate(dt), inMonth: true });
    }
    while (cells.length < 42) {
      const nextDay = cells.length - (startOffset + daysInMonth) + 1;
      const dt = new Date(viewYear, viewMonth + 1, nextDay);
      cells.push({ dt, iso: toIsoDate(dt), inMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePickIso = (iso) => {
    if (!activeInputRef.current) return;
    setNativeInputValue(activeInputRef.current, iso);
    closePicker();
  };

  const shiftMonth = (delta) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  if (!activeInput) return null;

  const yearStart = Math.floor(viewYear / 12) * 12;
  const yearList = Array.from({ length: 12 }, (_, i) => yearStart + i);

  return (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        top: coords.openUp ? undefined : `${coords.top}px`,
        bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
        left: `${coords.left}px`,
        width: '280px',
        zIndex: 999999,
      }}
      className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden font-sans select-none animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Header Kalender */}
      <div className="bg-gradient-to-r from-[#004a73] to-[#0284c7] text-white px-3 py-2.5 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => (mode === 'years' ? setViewYear((y) => y - 12) : shiftMonth(-1))}
          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
          title="Sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'months' ? 'days' : 'months'))}
            className="px-2 py-1 rounded-lg hover:bg-white/20 text-xs font-extrabold cursor-pointer transition-colors"
          >
            {MONTHS_ID[viewMonth]}
          </button>
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'years' ? 'days' : 'years'))}
            className="px-2 py-1 rounded-lg hover:bg-white/20 text-xs font-extrabold font-mono cursor-pointer transition-colors"
          >
            {viewYear}
          </button>
        </div>

        <button
          type="button"
          onClick={() => (mode === 'years' ? setViewYear((y) => y + 12) : shiftMonth(1))}
          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
          title="Berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Body Kalender */}
      <div className="p-2.5">
        {mode === 'months' ? (
          <div className="grid grid-cols-3 gap-1.5 py-1">
            {MONTHS_ID.map((mName, idx) => (
              <button
                key={mName}
                type="button"
                onClick={() => {
                  setViewMonth(idx);
                  setMode('days');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  idx === viewMonth
                    ? 'bg-[#004a73] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-[#004a73]'
                }`}
              >
                {mName.slice(0, 3)}
              </button>
            ))}
          </div>
        ) : mode === 'years' ? (
          <div className="grid grid-cols-3 gap-1.5 py-1">
            {yearList.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setViewYear(yr);
                  setMode('months');
                }}
                className={`py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                  yr === viewYear
                    ? 'bg-[#004a73] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-[#004a73]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        ) : (
          <>
            {/* Nama Hari */}
            <div className="grid grid-cols-7 mb-1">
              {DAYS_SHORT.map((d, i) => (
                <div
                  key={d}
                  className={`text-center text-[10px] font-extrabold py-1 uppercase ${
                    i === 6 ? 'text-rose-500' : 'text-slate-400'
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Grid Tanggal */}
            <div className="grid grid-cols-7 gap-0.5">
              {calendarCells.map((cell, idx) => {
                const isSelected = cell.iso === selectedIso;
                const isToday = cell.iso === todayIso;
                const isSunday = idx % 7 === 6;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handlePickIso(cell.iso)}
                    className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#004a73] text-white font-extrabold shadow-xs'
                        : isToday
                          ? 'bg-sky-50 text-[#004a73] font-extrabold ring-1 ring-[#0284c7]'
                          : !cell.inMonth
                            ? 'text-slate-300 hover:bg-slate-50'
                            : isSunday
                              ? 'text-rose-600 hover:bg-rose-50'
                              : 'text-slate-700 hover:bg-sky-50 hover:text-[#004a73]'
                    }`}
                  >
                    {cell.dt.getDate()}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Footer Pintasan */}
      <div className="px-2.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handlePickIso(todayIso)}
            className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#004a73] border border-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Calendar className="w-3 h-3" />
            <span>Hari Ini</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const yest = new Date(Date.now() - 24 * 60 * 60 * 1000);
              handlePickIso(toIsoDate(yest));
            }}
            className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold cursor-pointer"
          >
            Kemarin
          </button>
        </div>

        <button
          type="button"
          onClick={closePicker}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          title="Tutup"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
