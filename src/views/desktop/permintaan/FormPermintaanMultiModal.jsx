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
} from 'lucide-react';
import { api } from '../../../services/api';
import { Swal } from '../../../utils/swal';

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

// Parse tanggal Indonesia (misal "06 Des 2026 23:59") -> "2026-12-06"
function parseIndoDateToIso(str) {
  if (!str) return null;
  const s = String(str).trim();
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const months = {
    jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05',
    jun: '06', jul: '07', agu: '08', ags: '08', aug: '08', sep: '09',
    okt: '10', oct: '10', nov: '11', des: '12', dec: '12',
  };
  const m = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const monKey = m[2].toLowerCase().slice(0, 3);
    const mm = months[monKey];
    const yyyy = m[3];
    if (mm) return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

// Parse teks CSV / TSV (support paste langsung dari Excel maupun file CSV koma/titik-koma)
function parseImportText(rawText) {
  const lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  // Deteksi pemisah: Tab (Excel paste) > Titik koma (CSV Indo) > Koma
  const firstLine = lines[0];
  let sep = ',';
  if (firstLine.includes('\t')) sep = '\t';
  else if (firstLine.split(';').length > firstLine.split(',').length) sep = ';';

  const splitRow = (line) =>
    line.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, '').trim());

  const firstCells = splitRow(firstLine);
  const lowerFirst = firstCells.map((c) => c.toLowerCase());

  // Deteksi apakah baris pertama adalah header
  const hasHeader = lowerFirst.some(
    (c) =>
      c.includes('sku') ||
      c.includes('jumlah') ||
      c.includes('qty') ||
      c.includes('resi') ||
      c.includes('kedaluwarsa')
  );

  let skuIdx = -1;
  let qtyIdx = -1;
  let resiIdx = -1;
  let deadlineIdx = -1;

  if (hasHeader) {
    skuIdx = lowerFirst.findIndex((c) => c.includes('sku'));
    qtyIdx = lowerFirst.findIndex((c) => c.includes('jumlah') || c.includes('qty'));
    resiIdx = lowerFirst.findIndex((c) => c.includes('resi') || c.includes('reff') || c.includes('order'));
    deadlineIdx = lowerFirst.findIndex((c) => c.includes('kedaluwarsa') || c.includes('deadline'));
  } else {
    // Format tanpa header:
    // - 5 kolom (Waktu Kedaluwarsa | Waktu Cetak | Nomor Resi | SKU Gudang | Jumlah)
    // - 2 kolom (SKU | Jumlah)
    if (firstCells.length >= 5) {
      deadlineIdx = 0;
      resiIdx = 2;
      skuIdx = 3;
      qtyIdx = 4;
    } else if (firstCells.length >= 2) {
      skuIdx = 0;
      qtyIdx = 1;
    }
  }

  if (skuIdx === -1) skuIdx = firstCells.length >= 4 ? 3 : 0;
  if (qtyIdx === -1) qtyIdx = firstCells.length >= 5 ? 4 : 1;

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const parsedRows = [];

  for (const line of dataLines) {
    const cells = splitRow(line);
    const sku = String(cells[skuIdx] || '').trim();
    if (!sku) continue;
    const rawQty = String(cells[qtyIdx] || '1').replace(/[^0-9.,]/g, '').replace(',', '.');
    const qty = Math.max(1, Math.round(Number(rawQty) || 1));
    const resi = resiIdx >= 0 ? String(cells[resiIdx] || '').trim() : '';
    const deadlineRaw = deadlineIdx >= 0 ? String(cells[deadlineIdx] || '').trim() : '';
    const deadlineIso = parseIndoDateToIso(deadlineRaw);

    parsedRows.push({ sku, qty, resi, deadlineIso });
  }

  return parsedRows;
}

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
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextWeekStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const makeBatchReff = () => {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const r = Math.floor(100 + Math.random() * 900);
    return `REQ-${d}-${r}`;
  };

  const [header, setHeader] = useState({
    tglMasuk: todayStr,
    deadline: nextWeekStr,
    sumberPermintaan: 'Stok Gudang',
    noReff: makeBatchReff(),
    prioritas: 'Normal',
    catatan: '',
  });

  const [rows, setRows] = useState([
    { id: Date.now(), sku: '', qty: 1, catatan: '' },
  ]);

  // Import panel state
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [mergeSameSku, setMergeSameSku] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setHeader({
        tglMasuk: new Date().toISOString().slice(0, 10),
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        sumberPermintaan: sumberOptions[0] || 'Stok Gudang',
        noReff: makeBatchReff(),
        prioritas: 'Normal',
        catatan: '',
      });
      setRows([{ id: Date.now(), sku: '', qty: 1, catatan: '' }]);
      setShowImportPanel(false);
      setPasteText('');
      setSaving(false);
    }
  }, [isOpen]);

  const handleAddRow = () => {
    setRows((prev) => [...prev, { id: Date.now() + Math.random(), sku: '', qty: 1, catatan: '' }]);
  };

  const handleUpdateRow = (id, field, val) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const handleRemoveRow = (id) => {
    setRows((prev) => {
      if (prev.length <= 1) return [{ id: Date.now(), sku: '', qty: 1, catatan: '' }];
      return prev.filter((r) => r.id !== id);
    });
  };

  // Proses hasil import (dari Paste Excel atau File CSV)
  const applyImportedText = (rawText) => {
    const parsed = parseImportText(rawText);
    if (parsed.length === 0) {
      Swal.fire('Format Tidak Terbaca', 'Pastikan data berisi kolom SKU Gudang dan Jumlah (bisa copy-paste langsung dari Excel).', 'warning');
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
            sku: item.sku,
            qty: item.qty,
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
        sku: g.sku,
        qty: g.qty,
        catatan: g.resis.length > 0 ? `${g.resis.length} Resi (${g.resis.slice(0, 2).join(', ')}${g.resis.length > 2 ? ', ...' : ''})` : '',
      }));
    } else {
      finalItems = parsed.map((p, idx) => ({
        id: Date.now() + idx + Math.random(),
        sku: p.sku,
        qty: p.qty,
        catatan: p.resi ? `Resi: ${p.resi}` : '',
      }));
    }

    // Cocokkan SKU case-insensitive dengan master produk
    const normalizedItems = finalItems.map((it) => {
      const match = products.find((p) => (p.sku || '').toLowerCase() === it.sku.toLowerCase());
      return {
        ...it,
        sku: match ? match.sku : it.sku,
      };
    });

    setRows((prev) => {
      const existingFilled = prev.filter((r) => r.sku);
      return [...existingFilled, ...normalizedItems];
    });
    setPasteText('');
    setShowImportPanel(false);

    const totalImportedQty = normalizedItems.reduce((s, r) => s + Number(r.qty || 0), 0);
    Swal.fire({
      icon: 'success',
      title: 'Import Berhasil!',
      text: `${parsed.length} baris data masuk menjadi ${normalizedItems.length} produk (${totalImportedQty} Pcs).`,
      timer: 1800,
      showConfirmButton: false,
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      applyImportedText(ev.target?.result || '');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'Waktu Kedaluwarsa,Waktu Cetak,Nomor Resi,SKU Gudang,Jumlah',
      '06 Des 2026 23:59,01 Des 2026 13:07,JY2451105473,ARU-MAHO-STANDAR,1',
      '07 Des 2026 23:59,02 Des 2026 13:34,JY2419438924,ARU-MAHO-STANDAR,2',
      '03 Des 2026 23:59,03 Des 2026 13:20,SPXID06575613928C,ARU-MAHO-JUMBO,1',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_import_permintaan_spk.csv';
    a.click();
    URL.revokeObjectURL(url);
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
        totalHppBahan += calcProductBahanHppPerPcs(prod, bahan) * q;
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
      const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const baseRand = Math.floor(100 + Math.random() * 800);
      const createdItems = [];

      for (let i = 0; i < validRows.length; i++) {
        const row = validRows[i];
        const prod = products.find((p) => p.sku === row.sku);
        const qty = Math.max(1, Number(row.qty) || 1);
        const recipe = getProductRecipe(prod);
        const hppBahanPerPcs = calcProductBahanHppPerPcs(prod, bahan);
        const noAntrian =
          validRows.length > 1
            ? `ANT-${dateCode}-${baseRand}-${i + 1}`
            : `ANT-${dateCode}-${baseRand}`;

        const combinedNote = [header.catatan, row.catatan].filter(Boolean).join(' • ');

        const payload = {
          noAntrian,
          tglMasuk: header.tglMasuk,
          sumberPermintaan: header.sumberPermintaan,
          noReff: header.noReff,
          sku: prod.sku,
          qty,
          prioritas: header.prioritas,
          deadline: header.deadline,
          status: 'Menunggu Cutting',
          catatan: combinedNote || 'Permintaan produksi gudang',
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
                Input Permintaan Produksi (Multi-Produk)
              </h3>
              <p className="text-[10.5px] text-slate-400 leading-none mt-0.5 truncate">
                Bisa input banyak produk dalam 1 SPK atau import langsung dari Excel / CSV
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
      <div className="flex-1 overflow-y-auto p-3 sm:p-4">
        <form id="form-multi-permintaan" onSubmit={handleSubmitAll} className="max-w-6xl mx-auto space-y-3 text-xs">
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
                    <span>Template CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File CSV</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.tsv,.txt"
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
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10.5px] font-bold text-slate-700">Sumber</label>
                  {onOpenManageSumber && (
                    <button
                      type="button"
                      onClick={onOpenManageSumber}
                      className="text-[10px] text-[#0284c7] hover:underline font-bold cursor-pointer"
                    >
                      Kelola
                    </button>
                  )}
                </div>
                <select
                  value={header.sumberPermintaan}
                  onChange={(e) => setHeader({ ...header, sumberPermintaan: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-semibold focus:border-[#0284c7] focus:outline-none cursor-pointer"
                >
                  {sumberOptions.map((opt) => (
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
                    <th className="py-2 px-2 text-center w-10 border-r border-[#3b4c5e]">No</th>
                    <th className="py-2 px-3 min-w-[260px] border-r border-[#3b4c5e]">Produk (SKU)</th>
                    <th className="py-2 px-2.5 w-36 border-r border-[#3b4c5e]">Varian / Ukuran</th>
                    <th className="py-2 px-2 text-center w-32 border-r border-[#3b4c5e]">Qty (Pcs)</th>
                    <th className="py-2 px-2.5 text-right w-28 border-r border-[#3b4c5e]">HPP Bahan/Pcs</th>
                    <th className="py-2 px-2.5 min-w-[160px] border-r border-[#3b4c5e]">Catatan / Resi</th>
                    <th className="py-2 px-2 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((row, idx) => {
                    const prod = products.find(
                      (p) => (p.sku || '').toLowerCase() === (row.sku || '').toLowerCase()
                    );
                    const hppBahan = prod ? calcProductBahanHppPerPcs(prod, bahan) : 0;

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-2 text-center font-bold text-slate-500 border-r border-slate-100">
                          {idx + 1}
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
                              className="w-14 h-7 px-1 text-center rounded border border-slate-300 font-mono font-bold text-slate-900 focus:border-[#0284c7] focus:outline-none"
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
                        <td className="py-1.5 px-2.5 text-right font-mono font-bold text-emerald-700 border-r border-slate-100">
                          Rp {hppBahan.toLocaleString('id-ID')}
                        </td>
                        <td className="py-1.5 px-2.5 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.catatan}
                            onChange={(e) => handleUpdateRow(row.id, 'catatan', e.target.value)}
                            placeholder="Opsional..."
                            className="w-full h-7 px-2 rounded border border-slate-200 text-[11px] focus:border-[#0284c7] focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center">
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
                : `Simpan ${summary.validCount > 0 ? `${summary.validCount} Produk ` : ''}ke Antrean`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
