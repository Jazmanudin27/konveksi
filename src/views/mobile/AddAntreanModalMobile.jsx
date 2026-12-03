import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Search,
  ChevronDown,
  Check,
  Plus,
  Trash2,
  FileSpreadsheet,
  Upload,
  Download,
  Flame,
  Clock,
  Sparkles,
  AlertCircle,
  ClipboardPaste,
  Warehouse,
} from 'lucide-react';
import { api } from '../../services/api';
import { Swal } from '../../utils/swal';

// Helper parse resep bahan produk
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
    const mm = months[m[2].toLowerCase().slice(0, 3)];
    if (mm) return `${m[3]}-${mm}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

function parseImportText(rawText) {
  const lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const firstLine = lines[0];
  let sep = ',';
  if (firstLine.includes('\t')) sep = '\t';
  else if (firstLine.split(';').length > firstLine.split(',').length) sep = ';';

  const splitRow = (line) =>
    line.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, '').trim());

  const firstCells = splitRow(firstLine);
  const lowerFirst = firstCells.map((c) => c.toLowerCase());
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
  } else if (firstCells.length >= 5) {
    deadlineIdx = 0;
    resiIdx = 2;
    skuIdx = 3;
    qtyIdx = 4;
  } else if (firstCells.length >= 2) {
    skuIdx = 0;
    qtyIdx = 1;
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
    parsedRows.push({ sku, qty, resi, deadlineIso: parseIndoDateToIso(deadlineRaw) });
  }
  return parsedRows;
}

// Picker Produk Bottom-Sheet Mobile
function MobileProductPicker({ products = [], value = '', onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedProd = useMemo(
    () => products.find((p) => (p.sku || '').toLowerCase() === (value || '').toLowerCase()) || null,
    [products, value]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return products.slice(0, 60);
    const q = query.toLowerCase();
    return products
      .filter((p) => {
        const sku = (p.sku || '').toLowerCase();
        const nama = (p.nama || p.namaProduk || p.nama_produk || '').toLowerCase();
        const kat = (p.kategori || '').toLowerCase();
        const v = (p.varian || '').toLowerCase();
        const u = (p.ukuran || '').toLowerCase();
        return sku.includes(q) || nama.includes(q) || kat.includes(q) || v.includes(q) || u.includes(q);
      })
      .slice(0, 60);
  }, [products, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('');
          setOpen(true);
        }}
        className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
          selectedProd
            ? 'border-sky-300 bg-sky-50/40'
            : value
            ? 'border-amber-400 bg-amber-50'
            : 'border-slate-300 bg-white'
        }`}
      >
        <div className="min-w-0 truncate">
          {selectedProd ? (
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-mono font-bold text-[10px] text-[#0284c7] bg-white px-1.5 py-0.2 rounded border border-sky-200 shrink-0">
                {selectedProd.sku}
              </span>
              <span className="font-bold text-xs text-slate-900 truncate">
                {selectedProd.nama || selectedProd.namaProduk || selectedProd.nama_produk}
              </span>
            </div>
          ) : value ? (
            <span className="font-mono font-bold text-xs text-amber-800">
              {value} (Belum di Master)
            </span>
          ) : (
            <span className="text-xs text-slate-400 font-medium">Silahkan pilih produk...</span>
          )}
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-t-3xl max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="font-extrabold text-sm text-slate-900">Pilih Produk (SKU)</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Cari SKU, nama, warna, ukuran..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#0284c7]"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Produk tidak ditemukan</div>
              ) : (
                filtered.map((p) => {
                  const isSel = (p.sku || '').toLowerCase() === (value || '').toLowerCase();
                  return (
                    <button
                      key={p.id || p.sku}
                      type="button"
                      onClick={() => {
                        onChange(p.sku);
                        setOpen(false);
                      }}
                      className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer ${
                        isSel ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[10.5px] text-[#0284c7] bg-white px-1.5 py-0.2 rounded border border-sky-200">
                            {p.sku}
                          </span>
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {p.nama || p.namaProduk || p.nama_produk}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5">
                          {p.kategori || '-'} • {p.varian || '-'} ({p.ukuran || '-'})
                        </div>
                      </div>
                      {isSel && <Check className="w-4 h-4 text-[#0284c7] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function AddAntreanModalMobile({
  isOpen,
  onClose,
  products = [],
  bahan = [],
  onAntreanCreated,
  isGudang = false,
}) {
  const makeBatchReff = () => {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const r = Math.floor(100 + Math.random() * 900);
    return `REQ-${d}-${r}`;
  };

  const [header, setHeader] = useState({
    tglMasuk: new Date().toISOString().slice(0, 10),
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    sumberPermintaan: isGudang ? 'Stok Gudang' : 'PO Pelanggan',
    noReff: makeBatchReff(),
    prioritas: 'Normal',
    catatan: '',
  });

  const [rows, setRows] = useState([{ id: Date.now(), sku: '', qty: 1, catatan: '' }]);
  const [showImport, setShowImport] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [mergeSameSku, setMergeSameSku] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setHeader({
        tglMasuk: new Date().toISOString().slice(0, 10),
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        sumberPermintaan: isGudang ? 'Stok Gudang' : 'Marketplace (Shopee/Tokped)',
        noReff: makeBatchReff(),
        prioritas: 'Normal',
        catatan: '',
      });
      setRows([{ id: Date.now(), sku: '', qty: 1, catatan: '' }]);
      setShowImport(false);
      setPasteText('');
      setSaving(false);
    }
  }, [isOpen, isGudang]);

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

  const applyImportedText = (rawText) => {
    const parsed = parseImportText(rawText);
    if (parsed.length === 0) {
      Swal.fire('Format Tidak Terbaca', 'Pastikan data berisi kolom SKU Gudang dan Jumlah.', 'warning');
      return;
    }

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
        catatan: g.resis.length > 0 ? `${g.resis.length} Resi` : '',
      }));
    } else {
      finalItems = parsed.map((p, i) => ({
        id: Date.now() + i + Math.random(),
        sku: p.sku,
        qty: p.qty,
        catatan: p.resi ? `Resi: ${p.resi}` : '',
      }));
    }

    const normalized = finalItems.map((it) => {
      const match = products.find((p) => (p.sku || '').toLowerCase() === it.sku.toLowerCase());
      return { ...it, sku: match ? match.sku : it.sku };
    });

    setRows((prev) => [...prev.filter((r) => r.sku), ...normalized]);
    setPasteText('');
    setShowImport(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => applyImportedText(ev.target?.result || '');
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'Waktu Kedaluwarsa,Waktu Cetak,Nomor Resi,SKU Gudang,Jumlah',
      '06 Des 2026 23:59,01 Des 2026 13:07,JY2451105473,ARU-MAHO-STANDAR,1',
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
      Swal.fire('Produk Kosong', 'Pilih minimal 1 produk.', 'warning');
      return;
    }

    const unknownRows = validRows.filter(
      (r) => !products.some((p) => (p.sku || '').toLowerCase() === r.sku.toLowerCase())
    );
    if (unknownRows.length > 0) {
      Swal.fire('SKU Belum Terdaftar', `Cek SKU: ${unknownRows.map((u) => u.sku).join(', ')}`, 'warning');
      return;
    }

    setSaving(true);
    try {
      const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const baseRand = Math.floor(100 + Math.random() * 800);
      const created = [];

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

        const res = await api.createAntrean({
          noAntrian,
          tglMasuk: header.tglMasuk,
          sumberPermintaan: header.sumberPermintaan,
          noReff: header.noReff,
          sku: prod.sku,
          qty,
          prioritas: header.prioritas,
          deadline: header.deadline,
          status: 'Menunggu Cutting',
          catatan: [header.catatan, row.catatan].filter(Boolean).join(' • ') || 'Permintaan produksi mobile',
          kebutuhanBahan: recipe,
          totalBiayaBahan: hppBahanPerPcs * qty,
          totalHpp: hppBahanPerPcs * qty,
          hppPerPcs: hppBahanPerPcs,
        });
        created.push(res);
      }

      if (onAntreanCreated) onAntreanCreated(created);
      onClose();
    } catch (err) {
      Swal.fire('Gagal', err.message || 'Gagal menyimpan permintaan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#f1f5f9] flex flex-col overflow-hidden font-sans select-none">
      {/* HEADER MOBILE */}
      <div className="bg-[#0b1329] text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Warehouse className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-extrabold text-xs text-white truncate">
              Input Permintaan (Multi-Produk)
            </h3>
            <p className="text-[10px] text-slate-400 truncate">
              Banyak produk dalam 1 SPK + Import CSV
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowImport((p) => !p)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
              showImport ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BODY SCROLLABLE */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        <form id="form-multi-mobile" onSubmit={handleSubmitAll} className="space-y-3">
          {/* PANEL IMPORT */}
          {showImport && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-emerald-950 text-xs flex items-center gap-1">
                  <ClipboardPaste className="w-3.5 h-3.5 text-emerald-700" />
                  Import Excel / CSV
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-2 py-1 rounded-lg bg-white text-emerald-800 border border-emerald-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Template
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Upload CSV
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
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste data Excel (Waktu Kedaluwarsa | Waktu Cetak | Resi | SKU Gudang | Jumlah)..."
                className="w-full p-2 rounded-xl border border-emerald-300 bg-white font-mono text-[10.5px]"
              />

              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-950">
                  <input
                    type="checkbox"
                    checked={mergeSameSku}
                    onChange={(e) => setMergeSameSku(e.target.checked)}
                    className="rounded"
                  />
                  <span>Gabung SKU sama</span>
                </label>
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => applyImportedText(pasteText)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-bold text-[11px] cursor-pointer"
                >
                  Proses Data
                </button>
              </div>
            </div>
          )}

          {/* INFO UMUM PERMINTAAN */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5 shadow-2xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">No. Reff / SPK</label>
                <input
                  type="text"
                  required
                  value={header.noReff}
                  onChange={(e) => setHeader({ ...header, noReff: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 font-mono font-bold text-[#0284c7] bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">Sumber</label>
                <select
                  value={header.sumberPermintaan}
                  onChange={(e) => setHeader({ ...header, sumberPermintaan: e.target.value })}
                  className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Stok Gudang">Stok Gudang</option>
                  <option value="Marketplace (Shopee/Tokped)">Marketplace</option>
                  <option value="PO Pelanggan">PO Pelanggan</option>
                  <option value="Toko Offline">Toko Offline</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">Tgl Masuk</label>
                <input
                  type="date"
                  required
                  value={header.tglMasuk}
                  onChange={(e) => setHeader({ ...header, tglMasuk: e.target.value })}
                  className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">Deadline</label>
                <input
                  type="date"
                  required
                  value={header.deadline}
                  onChange={(e) => setHeader({ ...header, deadline: e.target.value })}
                  className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'Urgent', icon: Flame, active: 'bg-rose-600 text-white border-rose-600' },
                { id: 'Normal', icon: Clock, active: 'bg-[#0284c7] text-white border-[#0284c7]' },
                { id: 'Low', icon: Sparkles, active: 'bg-slate-700 text-white border-slate-700' },
              ].map((p) => {
                const PIcon = p.icon;
                const active = header.prioritas === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setHeader({ ...header, prioritas: p.id })}
                    className={`py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                      active ? p.active : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <PIcon className="w-3 h-3" />
                    <span>{p.id}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={header.catatan}
              onChange={(e) => setHeader({ ...header, catatan: e.target.value })}
              placeholder="Catatan umum / SOP (opsional)..."
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
          </div>

          {/* DAFTAR PRODUK (KARTU PER PRODUK) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-slate-900">
                  Daftar Produk ({rows.filter((r) => r.sku).length})
                </span>
                {summary.unknownCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-0.5">
                    <AlertCircle className="w-3 h-3" /> {summary.unknownCount} SKU?
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddRow}
                className="px-3 py-1.5 rounded-xl bg-[#0284c7] text-white font-bold text-xs flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Produk</span>
              </button>
            </div>

            {rows.map((row, idx) => {
              const prod = products.find(
                (p) => (p.sku || '').toLowerCase() === (row.sku || '').toLowerCase()
              );
              const hppBahan = prod ? calcProductBahanHppPerPcs(prod, bahan) : 0;

              return (
                <div
                  key={row.id}
                  className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-black text-slate-400">PRODUK #{idx + 1}</span>
                    {prod && (
                      <span className="text-[10.5px] font-mono font-bold text-emerald-700">
                        HPP Bahan: Rp {hppBahan.toLocaleString('id-ID')}/pcs
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <MobileProductPicker
                    products={products}
                    value={row.sku}
                    onChange={(sku) => handleUpdateRow(row.id, 'sku', sku)}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateRow(row.id, 'qty', Math.max(1, Number(row.qty || 1) - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-100 font-black text-slate-700 cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        required
                        value={row.qty}
                        onChange={(e) => handleUpdateRow(row.id, 'qty', e.target.value)}
                        className="w-16 h-8 text-center rounded-lg border border-slate-300 font-mono font-black text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateRow(row.id, 'qty', Number(row.qty || 0) + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-100 font-black text-slate-700 cursor-pointer"
                      >
                        +
                      </button>
                      <span className="text-[11px] font-bold text-slate-500 ml-1">Pcs</span>
                    </div>

                    <input
                      type="text"
                      value={row.catatan}
                      onChange={(e) => handleUpdateRow(row.id, 'catatan', e.target.value)}
                      placeholder="Catatan / Resi..."
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      </div>

      {/* FOOTER BAR */}
      <div className="bg-white border-t border-slate-200 p-3 space-y-2 shrink-0 shadow-md">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-600">
            Total: <strong className="text-[#0284c7]">{summary.validCount} Produk ({summary.totalQty} Pcs)</strong>
          </span>
          <span className="font-mono font-bold text-emerald-700">
            HPP Bahan: Rp {summary.totalHppBahan.toLocaleString('id-ID')}
          </span>
        </div>
        <button
          type="submit"
          form="form-multi-mobile"
          disabled={saving || summary.validCount === 0}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>
            {saving
              ? 'Menyimpan...'
              : `Simpan ${summary.validCount > 0 ? `${summary.validCount} Produk ` : ''}ke Antrean`}
          </span>
        </button>
      </div>
    </div>
  );
}
