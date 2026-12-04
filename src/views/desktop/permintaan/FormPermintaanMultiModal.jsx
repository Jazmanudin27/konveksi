import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Warehouse,
  Plus,
  Search,
  Trash2,
  X,
  Check,
  ArrowLeft,
  ChevronDown,
  Upload,
  FileSpreadsheet,
  Download,
  Flame,
  Clock,
  Sparkles,
  AlertCircle,
  ClipboardPaste,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../../services/api';
import { Swal } from '../../../utils/swal';
import SetHppBahanModal from '../../../components/common/SetHppBahanModal';
import {
  parseImportText,
  parseImportFile,
  downloadExcelTemplate,
} from '../../../utils/excelImport';

// Helper parse resep bahan dari produk
function getProductRecipe(prod) {
  if (!prod) return [];
  if (Array.isArray(prod.kebutuhanBahan)) return prod.kebutuhanBahan;
  if (typeof prod.kebutuhanBahan === 'string' && prod.kebutuhanBahan.trim()) {
    try {
      const parsed = JSON.parse(prod.kebutuhanBahan);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
  }
  return [];
}

// Hitung HPP Bahan per Pcs dari resep produk
function calcProductBahanHppPerPcs(prod, masterBahan = []) {
  const recipe = getProductRecipe(prod);
  if (recipe.length === 0) return 0;
  return Math.round(
    recipe.reduce((sum, r) => {
      const match = masterBahan.find(
        (b) =>
          (r.kodeBahan && b.kodeBahan === r.kodeBahan) ||
          (b.namaBahan || '').toLowerCase() === (r.namaBahan || '').toLowerCase()
      );
      const harga = Number(match?.harga ?? r.hargaSatuan ?? 0);
      const qty = Number(r.qty ?? r.qtyPerPcs ?? 0);
      return sum + qty * harga;
    }, 0)
  );
}

// (Parser Excel/CSV & Template Excel diimpor dari utils/excelImport.js)

// Searchable Dropdown Produk per Baris
function ProductRowSelect({ products = [], value = '', onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const btnRef = useRef(null);
  const dropRef = useRef(null);
  const inputRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 320, openUp: false });

  const selectedProd = useMemo(
    () => products.find((p) => (p.sku || '').toLowerCase() === (value || '').toLowerCase()) || null,
    [products, value]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return products.slice(0, 80);
    const q = query.toLowerCase();
    return products
      .filter((p) => {
        const sku = (p.sku || '').toLowerCase();
        const nama = (p.nama || p.namaProduk || p.nama_produk || '').toLowerCase();
        const kat = (p.kategori || '').toLowerCase();
        const varian = (p.varian || '').toLowerCase();
        const uk = (p.ukuran || '').toLowerCase();
        return sku.includes(q) || nama.includes(q) || kat.includes(q) || varian.includes(q) || uk.includes(q);
      })
      .slice(0, 80);
  }, [products, query]);

  const updateCoords = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 260 && rect.top > 260;
    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 360)),
      width: Math.max(320, rect.width),
      openUp,
    });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      const onMove = () => updateCoords();
      const onClickOut = (e) => {
        if (
          btnRef.current && !btnRef.current.contains(e.target) &&
          dropRef.current && !dropRef.current.contains(e.target)
        ) {
          setIsOpen(false);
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
    }
  }, [isOpen]);

  return (
    <div className="relative w-full">
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!isOpen) {
            updateCoords();
            setQuery('');
          }
          setIsOpen((prev) => !prev);
        }}
        className={`w-full h-8 px-2.5 rounded-lg border text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
          selectedProd
            ? 'border-sky-300 bg-sky-50/40 hover:bg-sky-50'
            : value
            ? 'border-amber-400 bg-amber-50/60'
            : 'border-slate-300 bg-white hover:border-[#0284c7]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          {selectedProd ? (
            <>
              <span className="font-mono font-bold text-[10.5px] text-[#0284c7] bg-white px-1.5 py-0.2 rounded border border-sky-200 shrink-0">
                {selectedProd.sku}
              </span>
              <span className="font-bold text-slate-900 text-xs truncate">
                {selectedProd.nama || selectedProd.namaProduk || selectedProd.nama_produk}
              </span>
            </>
          ) : value ? (
            <span className="font-mono font-bold text-xs text-amber-800 truncate">
              {value} (SKU belum di Master)
            </span>
          ) : (
            <span className="text-xs text-slate-400 font-medium">Silahkan pilih produk...</span>
          )}
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div
          ref={dropRef}
          style={{
            position: 'fixed',
            top: coords.openUp ? undefined : `${coords.top}px`,
            bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
            left: `${coords.left}px`,
            width: `${Math.min(coords.width, window.innerWidth - 16)}px`,
            zIndex: 99999,
          }}
          className="bg-white rounded-xl shadow-2xl border border-slate-200 p-2 space-y-1.5"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Cari SKU, nama produk, warna, ukuran..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-8 pr-6 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:border-[#0284c7] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-100">
            {filtered.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Produk tidak ditemukan</div>
            ) : (
              filtered.map((p) => {
                const isSel = (p.sku || '').toLowerCase() === (value || '').toLowerCase();
                return (
                  <button
                    key={p.id || p.sku}
                    type="button"
                    onClick={() => {
                      onChange(p.sku);
                      setIsOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSel ? 'bg-sky-50 text-sky-950 font-bold' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[10px] text-[#0284c7] bg-white px-1 rounded border border-sky-200">
                          {p.sku}
                        </span>
                        <span className="font-bold text-xs truncate">
                          {p.nama || p.namaProduk || p.nama_produk}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">
                        {p.kategori || '-'} • {p.varian || '-'} ({p.ukuran || '-'})
                      </div>
                    </div>
                    {isSel && <Check className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />}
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

export default function FormPermintaanMultiModal({
  isOpen,
  onClose,
  products = [],
  bahan = [],
  sumberOptions = [],
  onOpenManageSumber,
  onSuccess,
  editItem = null,
}) {
  const isEdit = Boolean(editItem);
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextWeekStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const makeBatchReff = () => {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const r = Math.floor(100 + Math.random() * 900);
    return `REQ-${d}-${r}`;
  };

  // Opsi Sumber Permintaan tetap: Marketplace, Stok Gudang, Penjualan Offline, Lainnya
  const orderedSumberOptions = ['Marketplace', 'Stok Gudang', 'Penjualan Offline', 'Lainnya'];

  const [header, setHeader] = useState({
    tglMasuk: todayStr,
    deadline: nextWeekStr,
    sumberPermintaan: 'Marketplace',
    noReff: makeBatchReff(),
    prioritas: 'Normal',
    catatan: '',
  });

  const [rows, setRows] = useState([
    { id: Date.now(), noResi: '', sku: '', qty: 1, deadline: '', catatan: '', customRecipe: null },
  ]);

  // Modal Setting HPP Bahan per baris produk
  const [hppModalRowId, setHppModalRowId] = useState(null);

  // Import panel state
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [mergeSameSku, setMergeSameSku] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      if (editItem) {
        let parsedRecipe = null;
        if (Array.isArray(editItem.kebutuhanBahan) && editItem.kebutuhanBahan.length > 0) {
          parsedRecipe = editItem.kebutuhanBahan;
        } else if (typeof editItem.kebutuhanBahan === 'string' && editItem.kebutuhanBahan.trim()) {
          try {
            const p = JSON.parse(editItem.kebutuhanBahan);
            if (Array.isArray(p) && p.length > 0) parsedRecipe = p;
          } catch (_) {}
        }
        const matchedSumber = orderedSumberOptions.includes(editItem.sumberPermintaan)
          ? editItem.sumberPermintaan
          : 'Marketplace';
        setHeader({
          tglMasuk: editItem.tglMasuk || new Date().toISOString().slice(0, 10),
          deadline: editItem.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          sumberPermintaan: matchedSumber,
          noReff: editItem.noReff && editItem.noReff !== '-' ? editItem.noReff : (editItem.noAntrian || ''),
          prioritas: editItem.prioritas || 'Normal',
          catatan: editItem.catatan || '',
        });
        setRows([
          {
            id: editItem.id || Date.now(),
            noResi: editItem.noReff && editItem.noReff !== '-' ? editItem.noReff : '',
            sku: editItem.sku || '',
            qty: Number(editItem.qty) || 1,
            deadline: '',
            catatan: '',
            customRecipe: parsedRecipe,
          },
        ]);
      } else {
        setHeader({
          tglMasuk: new Date().toISOString().slice(0, 10),
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          sumberPermintaan: 'Marketplace',
          noReff: makeBatchReff(),
          prioritas: 'Normal',
          catatan: '',
        });
        setRows([{ id: Date.now(), noResi: '', sku: '', qty: 1, deadline: '', catatan: '', customRecipe: null }]);
      }
      setShowImportPanel(false);
      setPasteText('');
      setSaving(false);
    }
  }, [isOpen, editItem]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), noResi: '', sku: '', qty: 1, deadline: '', catatan: '', customRecipe: null },
    ]);
  };

  const handleUpdateRow = (id, field, val) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (field === 'sku') return { ...r, sku: val, customRecipe: null };
        return { ...r, [field]: val };
      })
    );
  };

  // Hitung HPP bahan efektif suatu baris (pakai customRecipe jika disetting, fallback resep master produk)
  const getRowRecipe = (row, prod) => {
    if (Array.isArray(row.customRecipe)) return row.customRecipe;
    return getProductRecipe(prod);
  };

  const getRowHppBahan = (row, prod) => {
    const rec = getRowRecipe(row, prod);
    if (!rec || rec.length === 0) return 0;
    return Math.round(
      rec.reduce((sum, r) => {
        const match = bahan.find(
          (b) =>
            (r.kodeBahan && b.kodeBahan === r.kodeBahan) ||
            (b.namaBahan || '').toLowerCase() === (r.namaBahan || '').toLowerCase()
        );
        const harga = Number(r.hargaSatuan ?? match?.harga ?? 0);
        const qty = Number(r.qty ?? r.qtyPerPcs ?? 0);
        return sum + qty * harga;
      }, 0)
    );
  };

  const handleRemoveRow = (id) => {
    setRows((prev) => {
      if (prev.length <= 1) {
        return [{ id: Date.now(), noResi: '', sku: '', qty: 1, deadline: '', catatan: '', customRecipe: null }];
      }
      return prev.filter((r) => r.id !== id);
    });
  };

  // Proses hasil import (dari Paste Excel atau File Excel .xlsx/.xls/.csv)
  const applyParsedItems = (parsed) => {
    if (!parsed || parsed.length === 0) {
      Swal.fire('Format Tidak Terbaca', 'Pastikan file/data berisi kolom SKU Gudang dan Jumlah.', 'warning');
      return;
    }

    // Jika ada deadline terdekat dari kolom Waktu Kedaluwarsa, isi otomatis ke header
    const deadlines = parsed.map((p) => p.deadlineIso).filter(Boolean).sort();
    if (deadlines.length > 0) {
      setHeader((prev) => ({ ...prev, deadline: deadlines[0] }));
    }

    let finalItems = [];
    if (mergeSameSku) {
      const grouped = new Map();
      for (const item of parsed) {
        const key = item.sku.toUpperCase();
        if (!grouped.has(key)) {
          grouped.set(key, {
            id: Date.now() + Math.random(),
            noResi: item.resi || '',
            sku: item.sku,
            qty: item.qty,
            deadline: item.deadlineIso || '',
            resis: item.resi ? [item.resi] : [],
          });
        } else {
          const g = grouped.get(key);
          g.qty += item.qty;
          if (item.resi) g.resis.push(item.resi);
        }
      }
      finalItems = Array.from(grouped.values()).map((g) => ({
        id: g.id,
        noResi: g.resis.length === 1 ? g.resis[0] : `${g.resis.length} Resi`,
        sku: g.sku,
        qty: g.qty,
        deadline: g.deadline,
        catatan: g.resis.length > 1 ? g.resis.slice(0, 3).join(', ') + (g.resis.length > 3 ? ', ...' : '') : '',
        customRecipe: null,
      }));
    } else {
      // Default: 1 baris per Resi & per Produk persis sesuai file import
      finalItems = parsed.map((p, idx) => ({
        id: Date.now() + idx + Math.random(),
        noResi: p.resi || '',
        sku: p.sku,
        qty: p.qty,
        deadline: p.deadlineIso || '',
        catatan: '',
        customRecipe: null,
      }));
    }

    // Cocokkan SKU dengan master produk: hanya masukkan yang ada di Master, skip yang tidak ada
    const validItems = [];
    const missingSkuSet = new Set();
    let skippedRowCount = 0;

    for (const it of finalItems) {
      const match = products.find((p) => (p.sku || '').toLowerCase() === it.sku.toLowerCase());
      if (match) {
        validItems.push({ ...it, sku: match.sku });
      } else {
        missingSkuSet.add(it.sku);
        skippedRowCount++;
      }
    }

    const missingSkus = Array.from(missingSkuSet);

    if (validItems.length > 0) {
      setRows((prev) => {
        const existingFilled = prev.filter((r) => r.sku);
        return [...existingFilled, ...validItems];
      });
    }
    setPasteText('');
    setShowImportPanel(false);

    const totalImportedQty = validItems.reduce((s, r) => s + Number(r.qty || 0), 0);

    if (validItems.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: `${missingSkus.length} SKU Tidak Ada di Master`,
        text: `Tidak ada data yang dimasukkan (${skippedRowCount} baris dilewati). Contoh SKU: ${missingSkus.slice(0, 6).join(', ')}${missingSkus.length > 6 ? ', ...' : ''}`,
      });
    } else if (missingSkus.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: `Import Selesai (${missingSkus.length} SKU Tidak Ada)`,
        text: `${validItems.length} baris (${totalImportedQty} Pcs) berhasil masuk. ${missingSkus.length} SKU (${skippedRowCount} baris) tidak ada di Master Produk dan dilewati: ${missingSkus.slice(0, 8).join(', ')}${missingSkus.length > 8 ? ', ...' : ''}`,
      });
    } else {
      Swal.fire({
        icon: 'success',
        title: 'Import Berhasil!',
        text: `${validItems.length} baris produk (${totalImportedQty} Pcs) berhasil masuk.`,
        timer: 1800,
        showConfirmButton: false,
      });
    }
  };

  const applyImportedText = (rawText) => {
    applyParsedItems(parseImportText(rawText));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseImportFile(file);
      applyParsedItems(parsed);
    } catch (err) {
      Swal.fire('Gagal Membaca File', err.message || 'Pastikan file berformat Excel (.xlsx/.xls) atau CSV.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    downloadExcelTemplate();
  };

  // Ringkasan Total Produk, Qty, & HPP Bahan
  const summary = useMemo(() => {
    let validCount = 0;
    let unknownCount = 0;
    let totalQty = 0;
    let totalHppBahan = 0;

    rows.forEach((r) => {
      if (!r.sku) return;
      const prod = products.find((p) => (p.sku || '').toLowerCase() === r.sku.toLowerCase());
      const q = Math.max(1, Number(r.qty) || 1);
      totalQty += q;
      if (prod) {
        validCount++;
        totalHppBahan += getRowHppBahan(r, prod) * q;
      } else {
        unknownCount++;
      }
    });

    return { validCount, unknownCount, totalQty, totalHppBahan };
  }, [rows, products, bahan]);

  const handleSubmitAll = async (e) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.sku && Number(r.qty) > 0);
    if (validRows.length === 0) {
      Swal.fire('Produk Belum Dipilih', 'Pilih minimal 1 produk atau import dari Excel/CSV.', 'warning');
      return;
    }

    const unknownRows = validRows.filter(
      (r) => !products.some((p) => (p.sku || '').toLowerCase() === r.sku.toLowerCase())
    );
    if (unknownRows.length > 0) {
      Swal.fire(
        'Ada SKU Belum Terdaftar',
        `SKU berikut tidak ada di Master Produk: ${unknownRows.map((u) => u.sku).join(', ')}. Pilih produk yang valid atau hapus barisnya.`,
        'warning'
      );
      return;
    }

    setSaving(true);
    try {
      if (isEdit && editItem) {
        const row = validRows[0];
        const prod = products.find(
          (p) => (p.sku || '').toLowerCase() === (row.sku || '').toLowerCase()
        );
        const qty = Math.max(1, Number(row.qty) || 1);
        const recipe = getRowRecipe(row, prod);
        const hppBahanPerPcs = getRowHppBahan(row, prod);

        const payload = {
          ...editItem,
          tglMasuk: header.tglMasuk,
          sumberPermintaan: header.sumberPermintaan,
          noReff: (row.noResi && row.noResi.trim()) || header.noReff,
          sku: prod.sku,
          namaProduk: prod.nama || prod.namaProduk || prod.nama_produk || editItem.namaProduk || '-',
          kategori: prod.kategori || editItem.kategori || '-',
          varian: prod.varian || editItem.varian || '-',
          ukuran: prod.ukuran || editItem.ukuran || '-',
          skuBahan: prod.skuBahan || prod.sku_bahan || editItem.skuBahan || '-',
          qty,
          prioritas: header.prioritas,
          deadline: header.deadline,
          catatan: header.catatan || '',
          kebutuhanBahan: recipe,
          totalBiayaBahan: hppBahanPerPcs * qty,
          totalHpp: hppBahanPerPcs * qty,
          hppPerPcs: hppBahanPerPcs,
        };

        await api.updateAntrean(editItem.id, payload);

        Swal.fire({
          icon: 'success',
          title: 'Perubahan Tersimpan!',
          text: `Data permintaan ${editItem.noAntrian || ''} berhasil diperbarui.`,
          timer: 1600,
          showConfirmButton: false,
        });

        if (onSuccess) await onSuccess([payload]);
        onClose();
        return;
      }

      const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const baseRand = Math.floor(100 + Math.random() * 800);
      const createdItems = [];

      for (let i = 0; i < validRows.length; i++) {
        const row = validRows[i];
        const prod = products.find((p) => p.sku === row.sku);
        const qty = Math.max(1, Number(row.qty) || 1);
        const recipe = getRowRecipe(row, prod);
        const hppBahanPerPcs = getRowHppBahan(row, prod);
        const noAntrian =
          validRows.length > 1
            ? `ANT-${dateCode}-${baseRand}-${i + 1}`
            : `ANT-${dateCode}-${baseRand}`;

        const combinedNote = [header.catatan, row.catatan].filter(Boolean).join(' • ');

        const payload = {
          noAntrian,
          tglMasuk: header.tglMasuk,
          sumberPermintaan: header.sumberPermintaan,
          noReff: (row.noResi && row.noResi.trim()) || header.noReff,
          sku: prod.sku,
          qty,
          prioritas: header.prioritas,
          deadline: header.deadline,
          status: 'Menunggu Cutting',
          catatan: combinedNote || (row.noResi ? `Resi: ${row.noResi}` : 'Permintaan produksi gudang'),
          kebutuhanBahan: recipe,
          totalBiayaBahan: hppBahanPerPcs * qty,
          totalHpp: hppBahanPerPcs * qty,
          hppPerPcs: hppBahanPerPcs,
        };

        const res = await api.createAntrean(payload);
        createdItems.push(res);
      }

      Swal.fire({
        icon: 'success',
        title: 'Permintaan Tersimpan!',
        text: `${createdItems.length} produk (${summary.totalQty} Pcs) berhasil masuk ke antrean produksi (Reff: ${header.noReff}).`,
        timer: 1800,
        showConfirmButton: false,
      });

      if (onSuccess) await onSuccess(createdItems);
      onClose();
    } catch (err) {
      Swal.fire('Gagal Menyimpan', err.message || 'Terjadi kesalahan saat menyimpan permintaan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#f1f5f9] flex flex-col overflow-hidden animate-fade-in font-sans">
      {/* HEADER BAR */}
      <div className="bg-[#0b1329] text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold cursor-pointer border border-white/15"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
              <Warehouse className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm text-white leading-tight truncate">
                {isEdit
                  ? `Edit Permintaan Produksi (${editItem?.noAntrian || ''})`
                  : 'Input Permintaan Produksi (Multi-Produk)'}
              </h3>
              <p className="text-[10.5px] text-slate-400 leading-none mt-0.5 truncate">
                {isEdit
                  ? 'Perbarui data produk, qty, deadline, sumber, atau resep HPP bahan'
                  : 'Bisa input banyak produk dalam 1 SPK atau import langsung dari Excel / CSV'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isEdit && (
            <button
              type="button"
              onClick={() => setShowImportPanel((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                showImportPanel
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Import Excel / CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 w-full">
        <form id="form-multi-permintaan" onSubmit={handleSubmitAll} className="w-full space-y-3 text-xs">
          {/* PANEL IMPORT EXCEL / CSV */}
          {showImportPanel && (
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-3.5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardPaste className="w-4 h-4 text-emerald-700" />
                  <div>
                    <h4 className="font-extrabold text-emerald-950 text-xs">
                      Import Data Permintaan (Copy-Paste Excel atau Upload CSV)
                    </h4>
                    <p className="text-[10.5px] text-emerald-800">
                      Mendukung format: <code>Waktu Kedaluwarsa | Waktu Cetak | Nomor Resi | SKU Gudang | Jumlah</code> atau <code>SKU | Jumlah</code>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Template Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Excel / CSV</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.tsv,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Paste langsung data dari Excel di sini (Ctrl+V)...\nContoh:\n06 Des 2026 23:59\t01 Des 2026 13:07\tJY2451105473\tARU-MAHO-STANDAR\t1'}
                className="w-full p-2.5 rounded-lg border border-emerald-300 bg-white font-mono text-[11px] text-slate-800 focus:outline-none focus:border-emerald-600"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-emerald-950 font-bold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={mergeSameSku}
                    onChange={(e) => setMergeSameSku(e.target.checked)}
                    className="rounded cursor-pointer"
                  />
                  <span>Gabungkan SKU yang sama (otomatis jumlahkan Qty per SKU)</span>
                </label>

                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => applyImportedText(pasteText)}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold text-xs cursor-pointer shadow-xs"
                >
                  Proses Data Paste → Masukkan ke Daftar Produk
                </button>
              </div>
            </div>
          )}

          {/* CARD 1: INFO UMUM PERMINTAAN (RINGKAS & RAPIH) */}
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  No. Reff / Batch SPK
                </label>
                <input
                  type="text"
                  required
                  value={header.noReff}
                  onChange={(e) => setHeader({ ...header, noReff: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 font-mono font-bold text-[#0284c7] bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Tgl Masuk
                </label>
                <input
                  type="date"
                  required
                  value={header.tglMasuk}
                  onChange={(e) => setHeader({ ...header, tglMasuk: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Deadline Selesai
                </label>
                <input
                  type="date"
                  required
                  value={header.deadline}
                  onChange={(e) => setHeader({ ...header, deadline: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Sumber
                </label>
                <select
                  value={header.sumberPermintaan}
                  onChange={(e) => setHeader({ ...header, sumberPermintaan: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-semibold focus:border-[#0284c7] focus:outline-none cursor-pointer"
                >
                  {orderedSumberOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Prioritas
                </label>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg border border-slate-300 bg-slate-50 h-8">
                  {[
                    { id: 'Urgent', icon: Flame, active: 'bg-rose-600 text-white' },
                    { id: 'Normal', icon: Clock, active: 'bg-[#0284c7] text-white' },
                    { id: 'Low', icon: Sparkles, active: 'bg-slate-700 text-white' },
                  ].map((p) => {
                    const PIcon = p.icon;
                    const active = header.prioritas === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setHeader({ ...header, prioritas: p.id })}
                        className={`rounded-md text-[10px] font-bold flex items-center justify-center gap-0.5 cursor-pointer transition-all ${
                          active ? p.active : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        <PIcon className="w-2.5 h-2.5" />
                        <span>{p.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <input
                type="text"
                value={header.catatan}
                onChange={(e) => setHeader({ ...header, catatan: e.target.value })}
                placeholder="Catatan umum permintaan / SOP (opsional)..."
                className="w-full h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none text-xs"
              />
            </div>
          </div>

          {/* CARD 2: TABEL DAFTAR PRODUK (BANYAK PRODUK DALAM 1 PERMINTAAN) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs text-slate-900">
                  Daftar Produk dalam Permintaan
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-mono text-[10.5px] font-bold">
                  {rows.filter((r) => r.sku).length} Produk • {summary.totalQty.toLocaleString('id-ID')} Pcs
                </span>
                {summary.unknownCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold inline-flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {summary.unknownCount} SKU belum ada di Master
                  </span>
                )}
              </div>

              {!isEdit && (
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Tambah Produk</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#2b3a4a] text-white text-[10.5px] font-bold uppercase tracking-wider">
                    <th className="py-2 px-2 text-center w-10 border-r border-[#3b4c5e]">No</th>
                    <th className="py-2 px-2.5 min-w-[165px] border-r border-[#3b4c5e]">Nomor Resi</th>
                    <th className="py-2 px-3 min-w-[240px] border-r border-[#3b4c5e]">Produk (SKU)</th>
                    <th className="py-2 px-2.5 w-32 border-r border-[#3b4c5e]">Varian / Ukuran</th>
                    <th className="py-2 px-2 text-center w-28 border-r border-[#3b4c5e]">Qty (Pcs)</th>
                    <th className="py-2 px-2.5 text-right w-36 border-r border-[#3b4c5e]">HPP Bahan/Pcs</th>
                    <th className="py-2 px-2 text-center w-11"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((row, idx) => {
                    const prod = products.find(
                      (p) => (p.sku || '').toLowerCase() === (row.sku || '').toLowerCase()
                    );
                    const hppBahan = prod ? getRowHppBahan(row, prod) : 0;
                    const recipeCount = prod ? getRowRecipe(row, prod).length : 0;

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-2 text-center font-bold text-slate-500 border-r border-slate-100">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-2 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.noResi || ''}
                            onChange={(e) => handleUpdateRow(row.id, 'noResi', e.target.value)}
                            placeholder="No. Resi / Reff..."
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 font-mono text-[11px] font-bold text-slate-800 bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2.5 border-r border-slate-100">
                          <ProductRowSelect
                            products={products}
                            value={row.sku}
                            onChange={(sku) => handleUpdateRow(row.id, 'sku', sku)}
                          />
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-600 border-r border-slate-100 text-[11px]">
                          {prod ? `${prod.varian || '-'} / ${prod.ukuran || '-'}` : '-'}
                        </td>
                        <td className="py-1.5 px-2 border-r border-slate-100">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleUpdateRow(row.id, 'qty', Math.max(1, Number(row.qty || 1) - 1))}
                              className="w-6.5 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              required
                              value={row.qty}
                              onChange={(e) => handleUpdateRow(row.id, 'qty', e.target.value)}
                              className="w-12 h-7 px-1 text-center rounded border border-slate-300 font-mono font-bold text-slate-900 focus:border-[#0284c7] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateRow(row.id, 'qty', Number(row.qty || 0) + 1)}
                              className="w-6.5 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 text-right border-r border-slate-100 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="font-mono font-bold text-emerald-700">
                              Rp {hppBahan.toLocaleString('id-ID')}
                            </span>
                            {prod && (
                              <button
                                type="button"
                                onClick={() => setHppModalRowId(row.id)}
                                className="px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                title="Setting Resep & HPP Bahan Baku"
                              >
                                <SlidersHorizontal className="w-2.5 h-2.5" />
                                <span>{recipeCount > 0 ? `Set (${recipeCount})` : 'Set'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          {!isEdit && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(row.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Hapus Baris"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </form>
      </div>

      {/* FOOTER BAR */}
      <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="text-slate-600">
            Reff: <strong className="font-mono text-slate-900">{header.noReff}</strong>
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-600">
            Total: <strong className="text-[#0284c7]">{summary.validCount} Produk ({summary.totalQty.toLocaleString('id-ID')} Pcs)</strong>
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-600">
            Est. HPP Bahan: <strong className="font-mono text-emerald-700">Rp {summary.totalHppBahan.toLocaleString('id-ID')}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="form-multi-permintaan"
            disabled={saving || summary.validCount === 0}
            className="h-8 px-5 rounded-lg bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              {saving
                ? 'Menyimpan...'
                : isEdit
                ? 'Simpan Perubahan'
                : `Simpan ${summary.validCount > 0 ? `${summary.validCount} Produk ` : ''}ke Antrean`}
            </span>
          </button>
        </div>
      </div>
      {/* MODAL SETTING HPP BAHAN PER PRODUK */}
      {(() => {
        const targetRow = rows.find((r) => r.id === hppModalRowId);
        const targetProd = targetRow
          ? products.find((p) => (p.sku || '').toLowerCase() === (targetRow.sku || '').toLowerCase())
          : null;
        return (
          <SetHppBahanModal
            isOpen={Boolean(targetRow && targetProd)}
            onClose={() => setHppModalRowId(null)}
            product={targetProd}
            qtyBatch={targetRow?.qty || 1}
            initialRecipe={targetRow && targetProd ? getRowRecipe(targetRow, targetProd) : []}
            masterBahan={bahan}
            onSave={(cleanedRecipe) => {
              if (!targetRow) return;
              setRows((prev) =>
                prev.map((r) =>
                  r.id === targetRow.id ? { ...r, customRecipe: cleanedRecipe } : r
                )
              );
            }}
          />
        );
      })()}
    </div>
  );
}
