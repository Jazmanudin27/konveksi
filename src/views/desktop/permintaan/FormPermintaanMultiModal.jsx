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
  ReceiptText,
  Shirt,
  Layers,
  Coins,
  Boxes,
  CheckCircle2,
  Pencil,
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

  // Kalkulasi live khusus Edit Mode (menyamakan tampilan Show)
  const editMeta = useMemo(() => {
    if (!isEdit || !editItem) return null;
    const editRow = rows[0] || {};
    const editProd =
      products.find((p) => (p.sku || '').toLowerCase() === (editRow.sku || '').toLowerCase()) ||
      null;
    const editQty = Math.max(1, Number(editRow.qty) || 1);
    const editRecipe = getRowRecipe(editRow, editProd);
    const editHppBahanPerPcs = editProd ? getRowHppBahan(editRow, editProd) : 0;
    const editTotalBahan = editHppBahanPerPcs * editQty;

    const rawCut = Number(editItem.totalBiayaCutting || 0);
    const rawJht = Number(editItem.totalBiayaJahit || 0);
    const rawFin = Number(editItem.totalBiayaFinishing || 0);
    const tarifCut = Number(editItem.tarifCutting || 0) || 1500;
    const tarifJht = Number(editItem.tarifJahit || 0) || 3500;
    const tarifFin = Number(editItem.tarifFinishing || 0) || 1000;

    const biayaCut = rawCut > 0 ? rawCut : editQty * tarifCut;
    const biayaJht = rawJht > 0 ? rawJht : editQty * tarifJht;
    const biayaFin = rawFin > 0 ? rawFin : editQty * tarifFin;
    const totalUpah = biayaCut + biayaJht + biayaFin;

    const totalHpp = editTotalBahan + totalUpah;
    const hppPerPcs = Math.round(totalHpp / editQty);
    const hargaJual = Number(editProd?.harga || 0);
    const profitPerPcs = hargaJual > 0 ? hargaJual - hppPerPcs : 0;
    const marginPersen = hargaJual > 0 ? Math.round((profitPerPcs / hargaJual) * 100) : 0;
    const productImage = editProd?.gambar || editItem?.gambarProduk || '';

    return {
      editRow,
      editProd,
      editQty,
      editRecipe,
      editHppBahanPerPcs,
      editTotalBahan,
      biayaCut,
      biayaJht,
      biayaFin,
      totalUpah,
      totalHpp,
      hppPerPcs,
      hargaJual,
      profitPerPcs,
      marginPersen,
      productImage,
    };
  }, [isEdit, editItem, rows, products, bahan]);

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
        const totalBiayaBahan = hppBahanPerPcs * qty;
        const totalUpah = editMeta ? editMeta.totalUpah : 0;
        const totalHpp = totalBiayaBahan + totalUpah;
        const hppPerPcs = Math.round(totalHpp / qty);

        const payload = {
          ...editItem,
          tglMasuk: header.tglMasuk,
          sumberPermintaan: header.sumberPermintaan,
          noReff: (header.noReff && header.noReff.trim()) || (row.noResi && row.noResi.trim()) || '-',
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
          totalBiayaBahan,
          totalHpp,
          hppPerPcs,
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
    <div className="fixed inset-0 z-50 bg-[#edf1f7] flex flex-col overflow-hidden animate-fade-in font-sans">
      {/* HEADER BAR SERAGAM DENGAN SHOW */}
      <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-md text-xs font-bold transition-all cursor-pointer border border-white/20 shadow-xs shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>

          <div className="h-4 w-px bg-white/30 hidden sm:block"></div>

          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {isEdit ? (
              <Pencil className="w-4 h-4 text-white shrink-0" />
            ) : (
              <Warehouse className="w-4 h-4 text-white shrink-0" />
            )}
            <h3 className="font-extrabold text-sm tracking-tight text-white truncate">
              {isEdit
                ? 'Edit Lembar Antrean Permintaan Produksi'
                : 'Input Permintaan Produksi (Multi-Produk)'}
            </h3>
            {isEdit && editItem?.noAntrian && (
              <span className="font-mono font-bold text-xs bg-white/20 px-2 py-0.5 rounded border border-white/25 text-white shrink-0">
                {editItem.noAntrian}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEdit ? (
            <button
              type="submit"
              form="form-multi-permintaan"
              disabled={saving || summary.validCount === 0}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowImportPanel((prev) => !prev)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs ${
                showImportPanel
                  ? 'bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Import Excel / CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
            title="Tutup Halaman Penuh"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <form
          id="form-multi-permintaan"
          onSubmit={handleSubmitAll}
          className="max-w-[1440px] mx-auto w-full ui-detail-wrap text-xs"
        >
          {isEdit && editMeta ? (
            <>
              {/* STRIP KPI RINGKASAN ATAS (4 KARTU SEJAJAR SAMA PERSIS DENGAN SHOW) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 ui-grid-gap">
                <div className="ui-card ui-card-body flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Target Produksi
                    </span>
                    <span className="font-mono font-black text-lg text-[#0284c7] block leading-tight mt-0.5">
                      {editMeta.editQty.toLocaleString('id-ID')} Pcs
                    </span>
                    <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                      Deadline: <strong className="text-slate-700">{header.deadline || '-'}</strong>
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-[#0284c7] flex items-center justify-center shrink-0">
                    <Shirt className="w-4 h-4" />
                  </div>
                </div>

                <div className="ui-card ui-card-body flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Total Biaya Bahan
                    </span>
                    <span className="font-mono font-black text-lg text-slate-800 block leading-tight mt-0.5">
                      Rp {editMeta.editTotalBahan.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                      {editMeta.editRecipe.length} item terdaftar
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                    <Boxes className="w-4 h-4" />
                  </div>
                </div>

                <div className="ui-card ui-card-body flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Upah Borongan
                    </span>
                    <span className="font-mono font-black text-lg text-amber-700 block leading-tight mt-0.5">
                      Rp {editMeta.totalUpah.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                      Cutting + Jahit + Finishing
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                    <Coins className="w-4 h-4" />
                  </div>
                </div>

                <div className="ui-card ui-card-body border-emerald-200 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                      Estimasi HPP / Pcs
                    </span>
                    <span className="font-mono font-black text-lg text-emerald-700 block leading-tight mt-0.5">
                      Rp {editMeta.hppPerPcs.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                      Batch: <strong className="font-mono text-slate-700">Rp {editMeta.totalHpp.toLocaleString('id-ID')}</strong>
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* GRID 2 KOLOM: KIRI FORM INFORMASI SPK + SPESIFIKASI PRODUK (4 KOL), KANAN RESEP BAHAN + RINGKASAN HPP (8 KOL) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 ui-grid-gap items-start">
                {/* KOLOM KIRI */}
                <div className="lg:col-span-4 ui-stack-gap">
                  {/* KARTU 1: INFORMASI ANTREAN & SPK */}
                  <div className="ui-card overflow-hidden">
                    <div className="ui-card-header bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ReceiptText className="w-4 h-4 text-[#0284c7] shrink-0" />
                        <h4 className="font-bold text-xs text-slate-800 truncate">
                          Informasi Antrean &amp; SPK
                        </h4>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-[#fffbeb] text-[#b45309] border-[#fde68a] shrink-0">
                        {editItem?.status || 'Menunggu Cutting'}
                      </span>
                    </div>

                    <div className="ui-kv-list divide-y divide-slate-100">
                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">No. Antrian</span>
                        <span className="font-mono font-bold text-[#0284c7] bg-[#eff6ff] px-2 py-[1px] rounded border border-[#bfdbfe] inline-block">
                          {editItem?.noAntrian}
                        </span>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <label className="text-slate-500 font-medium shrink-0">No. Referensi / PO</label>
                        <input
                          type="text"
                          required
                          value={header.noReff}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHeader((prev) => ({ ...prev, noReff: val }));
                            handleUpdateRow(editMeta.editRow.id, 'noResi', val);
                          }}
                          className="w-48 max-w-[60%] h-7 px-2 rounded-md border border-slate-300 font-mono font-bold text-right text-[#0284c7] bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none text-xs"
                        />
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <label className="text-slate-500 font-medium shrink-0">Tanggal Masuk</label>
                        <input
                          type="date"
                          required
                          value={header.tglMasuk}
                          onChange={(e) => setHeader((prev) => ({ ...prev, tglMasuk: e.target.value }))}
                          className="w-48 max-w-[60%] h-7 px-2 rounded-md border border-slate-300 bg-white focus:border-[#0284c7] focus:outline-none text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <label className="text-slate-500 font-medium shrink-0">Target Deadline</label>
                        <input
                          type="date"
                          required
                          value={header.deadline}
                          onChange={(e) => setHeader((prev) => ({ ...prev, deadline: e.target.value }))}
                          className="w-48 max-w-[60%] h-7 px-2 rounded-md border border-slate-300 bg-white focus:border-[#0284c7] focus:outline-none text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <label className="text-slate-500 font-medium shrink-0">Sumber Permintaan</label>
                        <select
                          value={header.sumberPermintaan}
                          onChange={(e) =>
                            setHeader((prev) => ({ ...prev, sumberPermintaan: e.target.value }))
                          }
                          className="w-48 max-w-[60%] h-7 px-2 rounded-md border border-slate-300 bg-white font-semibold text-slate-800 focus:border-[#0284c7] focus:outline-none cursor-pointer text-xs"
                        >
                          {orderedSumberOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">Prioritas</span>
                        <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-md border border-slate-300 bg-slate-50 w-48 max-w-[60%] h-7">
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
                                onClick={() => setHeader((prev) => ({ ...prev, prioritas: p.id }))}
                                className={`rounded text-[10px] font-bold flex items-center justify-center gap-0.5 cursor-pointer transition-all ${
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

                      <div className="ui-kv-row space-y-1">
                        <label className="text-slate-500 font-medium block">Catatan Khusus</label>
                        <textarea
                          rows={2}
                          value={header.catatan}
                          onChange={(e) => setHeader((prev) => ({ ...prev, catatan: e.target.value }))}
                          placeholder="Catatan umum permintaan / SOP (opsional)..."
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none text-xs text-slate-800 resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* KARTU 2: SPESIFIKASI MODEL PRODUK */}
                  <div className="ui-card overflow-hidden">
                    <div className="ui-card-header bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Shirt className="w-4 h-4 text-[#0284c7] shrink-0" />
                        <h4 className="font-bold text-xs text-slate-800 truncate">
                          Spesifikasi Model Produk
                        </h4>
                      </div>
                      <span className="font-mono font-bold text-[10.5px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                        {editMeta.editQty.toLocaleString('id-ID')} Pcs
                      </span>
                    </div>

                    {editMeta.productImage && (
                      <div className="ui-card-body border-b border-slate-100 flex items-center gap-2.5 bg-slate-50/60">
                        <img
                          src={editMeta.productImage}
                          alt={editMeta.editProd?.nama || editMeta.editRow.sku}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-extrabold text-xs text-slate-900 truncate">
                            {editMeta.editProd?.nama ||
                              editMeta.editProd?.namaProduk ||
                              editMeta.editProd?.nama_produk ||
                              '-'}
                          </div>
                          <div className="font-mono text-[10.5px] font-bold text-[#0284c7] truncate mt-0.5">
                            {editMeta.editRow.sku}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="ui-kv-list divide-y divide-slate-100">
                      <div className="ui-kv-row space-y-1">
                        <label className="text-slate-500 font-medium block">Pilih Produk (SKU)</label>
                        <ProductRowSelect
                          products={products}
                          value={editMeta.editRow.sku}
                          onChange={(sku) => handleUpdateRow(editMeta.editRow.id, 'sku', sku)}
                        />
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">Nama Model Produk</span>
                        <span className="text-right font-semibold text-slate-800 truncate">
                          {editMeta.editProd?.nama ||
                            editMeta.editProd?.namaProduk ||
                            editMeta.editProd?.nama_produk ||
                            '-'}
                        </span>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">Kategori</span>
                        <span className="text-right font-semibold text-slate-800 truncate">
                          {editMeta.editProd?.kategori || '-'}
                        </span>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">Varian / Ukuran</span>
                        <span className="text-right font-semibold text-slate-800 truncate">
                          {editMeta.editProd
                            ? `${editMeta.editProd.varian || 'Polos'}${
                                editMeta.editProd.ukuran ? ` • ${editMeta.editProd.ukuran}` : ''
                              }`
                            : '-'}
                        </span>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium shrink-0">Bahan Baku Utama</span>
                        <span className="text-right font-mono font-semibold text-cyan-800 truncate">
                          {editMeta.editProd?.skuBahan || editMeta.editProd?.sku_bahan || '-'}
                        </span>
                      </div>

                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <label className="text-slate-500 font-medium shrink-0">Target Kuantitas (Pcs)</label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateRow(
                                editMeta.editRow.id,
                                'qty',
                                Math.max(1, Number(editMeta.editRow.qty || 1) - 1)
                              )
                            }
                            className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 font-bold text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            required
                            value={editMeta.editRow.qty}
                            onChange={(e) =>
                              handleUpdateRow(editMeta.editRow.id, 'qty', e.target.value)
                            }
                            className="w-16 h-7 px-1.5 text-center rounded border border-slate-300 font-mono font-bold text-slate-900 focus:border-[#0284c7] focus:outline-none text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateRow(
                                editMeta.editRow.id,
                                'qty',
                                Number(editMeta.editRow.qty || 0) + 1
                              )
                            }
                            className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 font-bold text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* KOLOM KANAN */}
                <div className="lg:col-span-8 ui-stack-gap">
                  {/* KARTU 3: KEBUTUHAN BAHAN & AKSESORIS PRODUKSI */}
                  <div className="ui-card overflow-hidden">
                    <div className="ui-card-header bg-[#f8fafc] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Layers className="w-4 h-4 text-[#0284c7] shrink-0" />
                        <h4 className="font-bold text-xs text-slate-800 truncate">
                          Kebutuhan Bahan &amp; Aksesoris Produksi
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0284c7] border border-sky-200 font-mono text-[10px] font-bold">
                          {editMeta.editRecipe.length} Item
                        </span>
                      </div>

                      {editMeta.editProd && (
                        <button
                          type="button"
                          onClick={() => setHppModalRowId(editMeta.editRow.id)}
                          className="px-2.5 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Atur Resep Bahan</span>
                        </button>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      {editMeta.editRecipe.length === 0 ? (
                        <div className="p-5 text-center space-y-2">
                          <div className="text-slate-400 text-xs">
                            Tidak ada rincian bahan/aksesoris khusus yang terdaftar untuk SPK ini.
                          </div>
                          {editMeta.editProd && (
                            <button
                              type="button"
                              onClick={() => setHppModalRowId(editMeta.editRow.id)}
                              className="px-3 py-1 rounded-md bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              <span>Tambah / Atur Resep Bahan</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#f8fafc] text-slate-500 text-[10px] font-extrabold uppercase border-b border-slate-200">
                              <th className="text-center w-10">NO</th>
                              <th>NAMA BAHAN / AKSESORIS</th>
                              <th className="text-center w-24">QTY / PCS</th>
                              <th className="text-center w-24">TOTAL QTY</th>
                              <th className="w-24">SATUAN</th>
                              <th className="text-right w-28">HARGA SATUAN</th>
                              <th className="text-right w-32">SUBTOTAL</th>
                            </tr>
                          </thead>
                          <tbody className="font-medium text-slate-700 divide-y divide-slate-100">
                            {editMeta.editRecipe.map((item, idx) => {
                              const match = bahan.find(
                                (b) =>
                                  (item.kodeBahan && b.kodeBahan === item.kodeBahan) ||
                                  (b.namaBahan || '').toLowerCase() ===
                                    (item.namaBahan || '').toLowerCase()
                              );
                              const qtyPerPcs = Number(item.qty ?? item.qtyPerPcs ?? 0);
                              const totalQtyItem = qtyPerPcs * editMeta.editQty;
                              const harga = Number(item.hargaSatuan ?? match?.harga ?? 0);
                              const sub = totalQtyItem * harga;
                              return (
                                <tr key={item.id || item.kodeBahan || idx}>
                                  <td className="text-center text-slate-400 font-semibold">
                                    {idx + 1}
                                  </td>
                                  <td className="font-bold text-slate-900">
                                    {item.namaBahan || match?.namaBahan || '-'}
                                  </td>
                                  <td className="text-center font-mono font-semibold text-slate-700">
                                    {qtyPerPcs.toLocaleString('id-ID')}
                                  </td>
                                  <td className="text-center font-mono font-bold text-slate-900">
                                    {totalQtyItem.toLocaleString('id-ID')}
                                  </td>
                                  <td>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200 text-[11px]">
                                      {item.satuan || match?.satuan || 'Pcs'}
                                    </span>
                                  </td>
                                  <td className="text-right font-mono font-semibold text-slate-700">
                                    Rp {harga.toLocaleString('id-ID')}
                                  </td>
                                  <td className="text-right font-mono font-bold text-[#0284c7] bg-sky-50/30">
                                    Rp {Math.round(sub).toLocaleString('id-ID')}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-50 border-t border-slate-200 font-bold text-xs">
                              <td colSpan={6} className="text-right text-slate-600">
                                Total Biaya Bahan ({editMeta.editQty} Pcs)
                              </td>
                              <td className="text-right font-mono text-[#0284c7]">
                                Rp {editMeta.editTotalBahan.toLocaleString('id-ID')}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* KARTU 4: RINGKASAN ESTIMASI BIAYA & HPP */}
                  <div className="ui-card overflow-hidden">
                    <div className="ui-card-header bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Coins className="w-4 h-4 text-[#0284c7] shrink-0" />
                        <h4 className="font-bold text-xs text-slate-800 truncate">
                          Ringkasan Estimasi Biaya &amp; HPP
                        </h4>
                      </div>
                      <span className="font-mono font-bold text-[11px] text-emerald-700">
                        HPP/Pcs: Rp {editMeta.hppPerPcs.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="ui-card-body grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
                      <div className="ui-kv-row flex items-center justify-between gap-3 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Biaya Bahan Baku</span>
                        <span className="font-mono font-bold text-[#0284c7]">
                          Rp {editMeta.editTotalBahan.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="ui-kv-row flex items-center justify-between gap-3 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Upah Cutting</span>
                        <span className="font-mono font-bold text-slate-800">
                          Rp {editMeta.biayaCut.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="ui-kv-row flex items-center justify-between gap-3 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Upah Jahit</span>
                        <span className="font-mono font-bold text-slate-800">
                          Rp {editMeta.biayaJht.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="ui-kv-row flex items-center justify-between gap-3 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Upah Finishing</span>
                        <span className="font-mono font-bold text-slate-800">
                          Rp {editMeta.biayaFin.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="ui-kv-row flex items-center justify-between gap-3 border-b border-slate-100 sm:border-b-0">
                        <span className="text-slate-500 font-medium">Total Upah Borongan</span>
                        <span className="font-mono font-bold text-amber-700">
                          Rp {editMeta.totalUpah.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="ui-kv-row flex items-center justify-between gap-3">
                        <span className="text-slate-500 font-medium">
                          Total HPP Batch ({editMeta.editQty} Pcs)
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          Rp {editMeta.totalHpp.toLocaleString('id-ID')}
                        </span>
                      </div>
                      {editMeta.hargaJual > 0 && (
                        <>
                          <div className="ui-kv-row flex items-center justify-between gap-3 border-t border-slate-100">
                            <span className="text-slate-500 font-medium">Harga Jual</span>
                            <span className="font-mono font-bold text-slate-800">
                              Rp {editMeta.hargaJual.toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div className="ui-kv-row flex items-center justify-between gap-3 border-t border-slate-100">
                            <span className="text-slate-500 font-medium">Estimasi Margin / Pcs</span>
                            <span
                              className={`font-mono font-bold ${
                                editMeta.profitPerPcs >= 0 ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {editMeta.profitPerPcs >= 0 ? '+' : ''}Rp{' '}
                              {editMeta.profitPerPcs.toLocaleString('id-ID')} (
                              {editMeta.marginPersen}%)
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* PANEL IMPORT EXCEL / CSV (CREATE MODE) */}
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

              {/* CARD 1: INFO UMUM PERMINTAAN (CREATE MODE) */}
              <div className="ui-card ui-card-body space-y-2.5">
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

              {/* CARD 2: TABEL DAFTAR PRODUK (CREATE MODE) */}
              <div className="ui-card overflow-hidden">
                <div className="ui-card-header bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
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

                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Tambah Produk</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#2b3a4a] text-white text-[10.5px] font-bold uppercase tracking-wider">
                        <th className="text-center w-10">No</th>
                        <th className="min-w-[165px]">Nomor Resi</th>
                        <th className="min-w-[240px]">Produk (SKU)</th>
                        <th className="w-32">Varian / Ukuran</th>
                        <th className="text-center w-28">Qty (Pcs)</th>
                        <th className="text-right w-36">HPP Bahan/Pcs</th>
                        <th className="text-center w-11"></th>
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
                            <td className="text-center font-bold text-slate-500">
                              {idx + 1}
                            </td>
                            <td>
                              <input
                                type="text"
                                value={row.noResi || ''}
                                onChange={(e) => handleUpdateRow(row.id, 'noResi', e.target.value)}
                                placeholder="No. Resi / Reff..."
                                className="w-full h-8 px-2 rounded-lg border border-slate-200 font-mono text-[11px] font-bold text-slate-800 bg-slate-50 focus:bg-white focus:border-[#0284c7] focus:outline-none"
                              />
                            </td>
                            <td>
                              <ProductRowSelect
                                products={products}
                                value={row.sku}
                                onChange={(sku) => handleUpdateRow(row.id, 'sku', sku)}
                              />
                            </td>
                            <td className="text-slate-600 text-[11px]">
                              {prod ? `${prod.varian || '-'} / ${prod.ukuran || '-'}` : '-'}
                            </td>
                            <td>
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
                            <td className="text-right whitespace-nowrap">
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
                            <td className="text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(row.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Hapus Baris"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </form>
      </div>

      {/* FOOTER BAR SERAGAM DENGAN SHOW */}
      <div className="bg-white border-t border-[#cbd5e1] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-md">
        <div className="flex items-center gap-3 text-xs flex-wrap">
          {isEdit ? (
            <>
              <span className="text-slate-500 font-medium">
                No Antrean: <span className="font-mono font-bold text-slate-800">{editItem?.noAntrian}</span>
              </span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="font-semibold text-slate-700">
                Total Target: <strong className="text-[#059669]">{summary.totalQty.toLocaleString('id-ID')} Pcs</strong>
              </span>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-md text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="form-multi-permintaan"
            disabled={saving || summary.validCount === 0}
            className="h-8 px-5 rounded-md bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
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
