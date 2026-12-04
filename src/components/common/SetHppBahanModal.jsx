import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, Layers, Check, Save } from 'lucide-react';
import { api } from '../../services/api';

export default function SetHppBahanModal({
  isOpen,
  onClose,
  product = null,
  qtyBatch = 1,
  initialRecipe = [],
  masterBahan = [],
  onSave, // (cleanedRecipe, hppPerPcs) => void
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

  const handleSelectBahan = (id, kode) => {
    const found = masterBahan.find((b) => b.kodeBahan === kode);
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (!found) return { ...it, kodeBahan: '', namaBahan: '' };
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
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs font-sans">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] text-xs">
        {/* Header */}
        <div className="bg-[#0b1329] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-sm text-white truncate">
                Setting Resep & HPP Bahan
              </h4>
              <p className="text-[10.5px] text-slate-300 font-mono truncate">
                {product.sku} • {product.nama || product.namaProduk || product.nama_produk}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 overflow-y-auto space-y-3 flex-1 bg-slate-50">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700 text-xs">
              Kebutuhan Bahan Baku per 1 Pcs Produk
            </span>
            <button
              type="button"
              onClick={handleAddRow}
              className="px-2.5 py-1 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bahan</span>
            </button>
          </div>

          <div className="space-y-2">
            {items.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-5 text-center text-slate-400">
                Belum ada bahan baku. Klik "+ Tambah Bahan" untuk menambahkan.
              </div>
            ) : (
              items.map((it, idx) => {
                const sub = Math.round((Number(it.qty) || 0) * (Number(it.hargaSatuan) || 0));
                return (
                  <div
                    key={it.id}
                    className="bg-white rounded-xl border border-slate-200 p-2.5 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[10.5px] text-slate-400 w-5">
                        #{idx + 1}
                      </span>
                      <select
                        value={it.kodeBahan}
                        onChange={(e) => handleSelectBahan(it.id, e.target.value)}
                        className="flex-1 h-8 px-2 rounded-lg border border-slate-300 bg-white font-semibold text-xs text-slate-800 focus:border-[#0284c7] focus:outline-none"
                      >
                        <option value="">-- Pilih Bahan dari Master --</option>
                        {masterBahan.map((b) => (
                          <option key={b.id || b.kodeBahan} value={b.kodeBahan}>
                            {b.kodeBahan} - {b.namaBahan} (Stok: {b.stok ?? 0} {b.satuan} • Rp {Number(b.harga || 0).toLocaleString('id-ID')})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(it.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Hapus Bahan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pl-7">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                          Qty / Pcs ({it.satuan || 'Pcs'})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={it.qty}
                          onChange={(e) => handleUpdate(it.id, 'qty', e.target.value)}
                          className="w-full h-7.5 px-2 rounded-lg border border-slate-300 font-mono font-bold text-slate-900 focus:border-[#0284c7] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                          Harga Satuan (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={it.hargaSatuan}
                          onChange={(e) => handleUpdate(it.id, 'hargaSatuan', Number(e.target.value) || 0)}
                          className="w-full h-7.5 px-2 rounded-lg border border-slate-300 font-mono font-bold text-right text-slate-900 focus:border-[#0284c7] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                          Subtotal / Pcs
                        </label>
                        <div className="h-7.5 px-2 rounded-lg bg-emerald-50 border border-emerald-200 font-mono font-black text-emerald-700 flex items-center justify-end">
                          Rp {sub.toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Ringkasan HPP Bahan */}
          <div className="bg-[#0b1329] text-white rounded-xl p-3 grid grid-cols-2 gap-2">
            <div className="bg-white/5 rounded-lg p-2">
              <span className="text-[10px] text-slate-400 block">
                Total Bahan Batch ({Number(qtyBatch || 1).toLocaleString('id-ID')} Pcs)
              </span>
              <span className="font-mono font-bold text-sm text-sky-300">
                Rp {totalBatch.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-lg p-2">
              <span className="text-[10px] text-emerald-300 font-bold uppercase block">
                ★ HPP BAHAN / PCS
              </span>
              <span className="font-mono font-black text-sm text-emerald-400">
                Rp {hppPerPcs.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveToMaster}
              onChange={(e) => setSaveToMaster(e.target.checked)}
              className="rounded cursor-pointer"
            />
            <Save className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>Simpan permanen ke Master Produk (otomatis terisi di SPK berikutnya)</span>
          </label>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={savingMaster}
            onClick={handleConfirm}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{savingMaster ? 'Menyimpan...' : 'Terapkan HPP Bahan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
