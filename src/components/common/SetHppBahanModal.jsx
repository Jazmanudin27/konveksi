import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  Layers,
  Check,
  Save,
  Search,
  ChevronDown,
  Package,
} from 'lucide-react';
import { api } from '../../services/api';

// Format angka ke ribuan Indonesia: 98000 -> "98.000"
function formatRupiahInput(num) {
  const n = Number(num) || 0;
  if (n <= 0) return '';
  return n.toLocaleString('id-ID');
}

// Searchable Dropdown Master Bahan Baku
function SearchableBahanPicker({
  masterBahan = [],
  valueKode = '',
  valueNama = '',
  disabledKodes = [],
  onSelect,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const btnRef = useRef(null);
  const dropRef = useRef(null);
  const inputRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 360, openUp: false });

  const selected = useMemo(
    () =>
      masterBahan.find(
        (b) =>
          (valueKode && b.kodeBahan === valueKode) ||
          (valueNama && (b.namaBahan || '').toLowerCase() === valueNama.toLowerCase())
      ) || null,
    [masterBahan, valueKode, valueNama]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return masterBahan.slice(0, 80);
    const q = query.toLowerCase();
    return masterBahan
      .filter(
        (b) =>
          (b.namaBahan || '').toLowerCase().includes(q) ||
          (b.kodeBahan || '').toLowerCase().includes(q) ||
          (b.satuan || '').toLowerCase().includes(q) ||
          (b.supplier || '').toLowerCase().includes(q)
      )
      .slice(0, 80);
  }, [masterBahan, query]);

  const updateCoords = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 270 && rect.top > 270;
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(10, Math.min(rect.left, window.innerWidth - 380)),
      width: Math.max(360, rect.width),
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    const onMove = () => updateCoords();
    const onClickOut = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        dropRef.current &&
        !dropRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    document.addEventListener('mousedown', onClickOut);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('mousedown', onClickOut);
    };
  }, [open]);

  return (
    <div className="relative w-full">
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open) {
            updateCoords();
            setQuery('');
          }
          setOpen((prev) => !prev);
        }}
        className={`w-full h-9 px-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
          selected
            ? 'bg-sky-50/60 border-sky-300 hover:bg-sky-50'
            : 'bg-white border-slate-300 hover:border-[#0284c7]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <Search className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
          {selected ? (
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="font-mono font-bold text-[10.5px] text-sky-800 bg-white px-1.5 py-0.5 rounded-md border border-sky-200 shrink-0">
                {selected.kodeBahan}
              </span>
              <span className="font-bold text-slate-900 text-xs truncate">
                {selected.namaBahan}
              </span>
              <span className="text-[10.5px] text-slate-500 font-mono shrink-0 hidden sm:inline">
                (Stok: {selected.stok ?? 0} {selected.satuan})
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-400 font-medium truncate">
              {valueNama || 'Cari & pilih bahan baku...'}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180 text-[#0284c7]' : ''}`}
        />
      </button>

      {open && (
        <div
          ref={dropRef}
          style={{
            position: 'fixed',
            top: coords.openUp ? undefined : `${coords.top}px`,
            bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
            left: `${coords.left}px`,
            width: `${Math.min(coords.width, window.innerWidth - 20)}px`,
            zIndex: 99999,
          }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 space-y-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Ketik kode atau nama bahan (kain, benang, kancing...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-[#0284c7] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-100">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Bahan baku tidak ditemukan
              </div>
            ) : (
              filtered.map((b) => {
                const isSel = selected && selected.kodeBahan === b.kodeBahan;
                const isUsed = !isSel && disabledKodes.includes(b.kodeBahan);
                return (
                  <button
                    key={b.id || b.kodeBahan}
                    type="button"
                    disabled={isUsed}
                    onClick={() => {
                      if (isUsed) return;
                      onSelect(b);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                      isUsed
                        ? 'bg-slate-50 text-slate-400 opacity-55 cursor-not-allowed'
                        : isSel
                        ? 'bg-sky-50 text-sky-950 font-bold cursor-pointer'
                        : 'hover:bg-slate-50 text-slate-800 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[10px] text-[#0284c7] bg-white px-1.5 py-0.2 rounded border border-sky-200">
                          {b.kodeBahan}
                        </span>
                        <span className="font-bold text-xs truncate">{b.namaBahan}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 font-mono flex items-center gap-2 mt-0.5">
                        <span className={Number(b.stok ?? 0) <= 10 ? 'text-rose-600 font-bold' : 'text-emerald-700'}>
                          Stok: {b.stok ?? 0} {b.satuan}
                        </span>
                        <span>•</span>
                        <span className="font-bold text-slate-700">
                          Rp {Number(b.harga || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                    {isSel ? (
                      <Check className="w-4 h-4 text-[#0284c7] shrink-0" />
                    ) : isUsed ? (
                      <span className="text-[10px] font-bold text-amber-600 shrink-0">Sudah Dipilih</span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SetHppBahanModal({
  isOpen,
  onClose,
  product = null,
  qtyBatch = 1,
  initialRecipe = [],
  masterBahan = [],
  onSave,
}) {
  const [items, setItems] = useState([]);
  const [saveToMaster, setSaveToMaster] = useState(true);
  const [savingMaster, setSavingMaster] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const normalized = (Array.isArray(initialRecipe) ? initialRecipe : []).map((r, idx) => {
        const match = masterBahan.find(
          (b) =>
            (r.kodeBahan && b.kodeBahan === r.kodeBahan) ||
            (b.namaBahan || '').toLowerCase() === (r.namaBahan || '').toLowerCase()
        );
        return {
          id: Date.now() + idx + Math.random(),
          kodeBahan: match?.kodeBahan || r.kodeBahan || '',
          namaBahan: match?.namaBahan || r.namaBahan || '',
          satuan: match?.satuan || r.satuan || 'Pcs',
          hargaSatuan: Number(r.hargaSatuan ?? match?.harga ?? 0),
          qty: Number(r.qty ?? r.qtyPerPcs ?? 1),
          catatan: r.catatan || '',
        };
      });
      setItems(
        normalized.length > 0
          ? normalized
          : [{ id: Date.now(), kodeBahan: '', namaBahan: '', satuan: 'Meter', hargaSatuan: 0, qty: 1, catatan: '' }]
      );
      setSaveToMaster(true);
      setSavingMaster(false);
    }
  }, [isOpen, initialRecipe, masterBahan]);

  const hppPerPcs = useMemo(() => {
    return Math.round(
      items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.hargaSatuan) || 0), 0)
    );
  }, [items]);

  const totalBatch = hppPerPcs * Math.max(1, Number(qtyBatch) || 1);

  const handleAddRow = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), kodeBahan: '', namaBahan: '', satuan: 'Pcs', hargaSatuan: 0, qty: 1, catatan: '' },
    ]);
  };

  const handleSelectBahan = (id, found) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        return {
          ...it,
          kodeBahan: found.kodeBahan || '',
          namaBahan: found.namaBahan || '',
          satuan: found.satuan || 'Pcs',
          hargaSatuan: Number(found.harga || 0),
        };
      })
    );
  };

  const handleUpdate = (id, field, val) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: val } : it)));
  };

  const handleHargaChange = (id, rawInput) => {
    const digits = String(rawInput || '').replace(/\D/g, '');
    const numeric = digits ? Number(digits) : 0;
    handleUpdate(id, 'hargaSatuan', numeric);
  };

  const handleDelete = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleConfirm = async () => {
    const cleaned = items
      .filter((it) => (it.kodeBahan || it.namaBahan) && Number(it.qty) > 0)
      .map((it) => ({
        kodeBahan: it.kodeBahan,
        namaBahan: it.namaBahan,
        satuan: it.satuan || 'Pcs',
        hargaSatuan: Number(it.hargaSatuan) || 0,
        qty: Number(it.qty) || 0,
        catatan: it.catatan || '',
      }));

    const finalHpp = Math.round(
      cleaned.reduce((sum, it) => sum + it.qty * it.hargaSatuan, 0)
    );

    if (saveToMaster && product?.sku) {
      setSavingMaster(true);
      try {
        await api.saveResepBahan(product.sku, cleaned, true);
      } catch (err) {
        console.warn('Gagal simpan resep ke master produk:', err);
      } finally {
        setSavingMaster(false);
      }
    }

    if (onSave) onSave(cleaned, finalHpp);
    onClose();
  };

  if (!isOpen || !product) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-sm font-sans animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] text-xs">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#0b1329] via-[#111f3f] to-[#0b1329] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0 shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-black text-base text-white tracking-tight">
                  Setting Resep & HPP Bahan
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 font-mono text-[10.5px] font-bold">
                  Batch {Number(qtyBatch || 1).toLocaleString('id-ID')} Pcs
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5 truncate">
                <Package className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-mono font-bold text-cyan-300">{product.sku}</span>
                <span>•</span>
                <span className="font-semibold text-white truncate">
                  {product.nama || product.namaProduk || product.nama_produk}
                </span>
                {(product.varian || product.ukuran) && (
                  <span className="text-slate-400 hidden sm:inline">
                    ({product.varian || '-'} / {product.ukuran || '-'})
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 bg-slate-50">
          {/* Toolbar Daftar Bahan */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h5 className="font-extrabold text-sm text-slate-900">
                Kebutuhan Bahan Baku per 1 Pcs
              </h5>
              <p className="text-[11px] text-slate-500">
                Cari bahan baku, atur pemakaian per pcs dan harga satuan (otomatis hitung HPP)
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddRow}
              className="px-3.5 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] active:scale-95 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Bahan</span>
            </button>
          </div>

          {/* Tabel Bahan Baku (Rapih & Lega) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {items.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-1">
                <p className="font-bold text-slate-600 text-xs">Belum ada bahan baku terdaftar</p>
                <p className="text-[11px]">Klik tombol "+ Tambah Bahan" di atas untuk menambahkan.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[10.5px] font-extrabold text-slate-600 uppercase tracking-wider">
                      <th className="py-2.5 px-2.5 text-center w-10">No</th>
                      <th className="py-2.5 px-3 min-w-[260px]">Bahan Baku (Cari)</th>
                      <th className="py-2.5 px-2 text-center w-24">Qty / Pcs</th>
                      <th className="py-2.5 px-2 text-center w-20">Satuan</th>
                      <th className="py-2.5 px-2.5 text-right w-40">Harga Satuan</th>
                      <th className="py-2.5 px-3 text-right w-36">Subtotal / Pcs</th>
                      <th className="py-2.5 px-2 text-center w-11"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((it, idx) => {
                      const sub = Math.round((Number(it.qty) || 0) * (Number(it.hargaSatuan) || 0));
                      const disabledKodes = items
                        .filter((other) => other.id !== it.id && other.kodeBahan)
                        .map((other) => other.kodeBahan);

                      return (
                        <tr key={it.id} className="hover:bg-sky-50/30 transition-colors">
                          <td className="py-2.5 px-2.5 text-center font-mono font-bold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <SearchableBahanPicker
                              masterBahan={masterBahan}
                              valueKode={it.kodeBahan}
                              valueNama={it.namaBahan}
                              disabledKodes={disabledKodes}
                              onSelect={(found) => handleSelectBahan(it.id, found)}
                            />
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={it.qty}
                              onChange={(e) => handleUpdate(it.id, 'qty', e.target.value)}
                              className="w-full h-9 px-2 text-center rounded-xl border border-slate-300 font-mono font-black text-slate-900 focus:border-[#0284c7] focus:outline-none bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <span className="inline-flex items-center justify-center w-full h-9 px-2 rounded-xl bg-slate-100 border border-slate-200 font-mono font-bold text-slate-700 text-[11px]">
                              {it.satuan || 'Pcs'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5">
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-slate-400 pointer-events-none">
                                Rp
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="0"
                                value={formatRupiahInput(it.hargaSatuan)}
                                onChange={(e) => handleHargaChange(it.id, e.target.value)}
                                className="w-full h-9 pl-8 pr-3 text-right rounded-xl border border-slate-300 font-mono font-black text-slate-900 focus:border-[#0284c7] focus:outline-none bg-white"
                              />
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-200 font-mono font-black text-emerald-700 flex items-center justify-end whitespace-nowrap">
                              Rp {sub.toLocaleString('id-ID')}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleDelete(it.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer transition-colors"
                              title="Hapus Bahan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Ringkasan Estimasi HPP Bahan */}
          <div className="bg-gradient-to-r from-[#0b1329] to-[#132245] text-white rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-sm">
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <span className="text-[10.5px] text-slate-400 font-bold uppercase tracking-wider block">
                  Total Bahan Batch ({Number(qtyBatch || 1).toLocaleString('id-ID')} Pcs)
                </span>
                <span className="font-mono font-black text-lg text-sky-300 mt-0.5 block">
                  Rp {totalBatch.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
            <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <span className="text-[10.5px] text-emerald-300 font-black uppercase tracking-wider block">
                  ★ HPP BAHAN / PCS
                </span>
                <span className="font-mono font-black text-xl text-emerald-400 mt-0.5 block">
                  Rp {hppPerPcs.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="bg-white border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveToMaster}
              onChange={(e) => setSaveToMaster(e.target.checked)}
              className="w-4 h-4 rounded cursor-pointer accent-[#0284c7]"
            />
            <Save className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>Simpan permanen ke Master Produk (otomatis di SPK berikutnya)</span>
          </label>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={savingMaster}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{savingMaster ? 'Menyimpan...' : 'Terapkan HPP Bahan'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
