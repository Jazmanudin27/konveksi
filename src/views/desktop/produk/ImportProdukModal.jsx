// src/views/desktop/produk/ImportProdukModal.jsx
import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  Check,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import { api } from '../../../services/api';
import { Swal } from '../../../utils/swal';

const TEMPLATE_HEADERS = [
  'SKU',
  'SKU Induk',
  'Nama Produk',
  'Kategori',
  'Varian / Warna',
  'Ukuran',
  'Bahan Kain',
  'Ongkos Potong',
  'Harga Jual',
  'HPP',
  'Stok',
  'Min Stok',
  'Status',
];

const TEMPLATE_EXAMPLES = [
  [
    'SAM-KHAK-SET',
    'SAMIRA',
    'SAMIRA',
    'SAMIRA',
    'KHAKI',
    'SET',
    'BHN-001',
    1800,
    185000,
    98000,
    10,
    5,
    'Aktif',
  ],
  [
    'AIS-BABY-ANAK M',
    'AISHA',
    'AISHA',
    'AISHA',
    'BABYPINK',
    'ANAK M',
    'BHN-002',
    1300,
    145000,
    75000,
    0,
    5,
    'Aktif',
  ],
];

function parseNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '')
    .replace(/rp/gi, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function mapRowToProduct(rawRow, headers) {
  const getVal = (aliases) => {
    for (let i = 0; i < headers.length; i++) {
      const norm = normalizeHeader(headers[i]);
      if (aliases.includes(norm)) {
        return rawRow[i];
      }
    }
    return '';
  };

  const sku = String(getVal(['sku', 'kodesku', 'skugudang', 'kodeproduk', 'kode']) || '').trim();
  const skuInduk = String(getVal(['skuinduk', 'kodeinduk', 'induk', 'model']) || '').trim();
  const namaProduk = String(getVal(['namaproduk', 'nama', 'produk', 'namabarang']) || '').trim();
  const kategori = String(getVal(['kategori', 'category']) || '').trim();
  const varian = String(getVal(['varianwarna', 'varian', 'warna', 'color']) || '').trim();
  const ukuran = String(getVal(['ukuran', 'size']) || '').trim();
  const skuBahan = String(getVal(['bahankain', 'skubahan', 'kodebahan', 'bahan']) || '').trim();
  const hargaPotong = parseNumber(getVal(['ongkospotong', 'hargapotong', 'tarifpotong', 'potong']));
  const harga = parseNumber(getVal(['hargajual', 'harga', 'price']));
  const hpp = parseNumber(getVal(['hpp', 'hargapokok', 'modal']));
  const stok = parseNumber(getVal(['stok', 'stock', 'qty', 'jumlah']));
  const minStok = parseNumber(getVal(['minstok', 'minimalstok', 'minstock', 'minimumstok', 'batasstok']));
  const statusRaw = String(getVal(['status']) || 'Aktif').trim();
  const status = ['Aktif', 'Produksi', 'Sample', 'Habis'].includes(statusRaw)
    ? statusRaw
    : 'Aktif';

  return {
    sku,
    skuInduk: skuInduk || kategori || namaProduk,
    namaProduk: namaProduk || skuInduk || kategori,
    kategori: kategori || skuInduk || namaProduk,
    varian,
    ukuran,
    skuBahan,
    hargaPotong,
    harga,
    hpp,
    stok,
    minStok,
    status,
  };
}

export default function ImportProdukModal({
  isOpen,
  onClose,
  existingProducts = [],
  onSuccess,
}) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const existingSkuSet = useMemo(() => {
    const s = new Set();
    existingProducts.forEach((p) => {
      if (p.sku) s.add(String(p.sku).trim().toLowerCase());
    });
    return s;
  }, [existingProducts]);

  const summary = useMemo(() => {
    let newCount = 0;
    let updateCount = 0;
    let invalidCount = 0;
    parsedRows.forEach((r) => {
      if (!r.sku || !r.namaProduk) {
        invalidCount++;
      } else if (existingSkuSet.has(r.sku.toLowerCase())) {
        updateCount++;
      } else {
        newCount++;
      }
    });
    return { newCount, updateCount, invalidCount, validCount: newCount + updateCount };
  }, [parsedRows, existingSkuSet]);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...TEMPLATE_EXAMPLES]);
    ws['!cols'] = [
      { wch: 22 },
      { wch: 16 },
      { wch: 20 },
      { wch: 16 },
      { wch: 16 },
      { wch: 12 },
      { wch: 14 },
      { wch: 15 },
      { wch: 14 },
      { wch: 14 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Produk_SKU');
    XLSX.writeFile(wb, 'Template_Import_Produk_SKU.xlsx');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

        const nonEmpty = aoa.filter((row) =>
          Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
        );
        if (nonEmpty.length < 2) {
          Swal.fire('File Kosong', 'Pastikan file berisi baris header dan minimal 1 baris data SKU.', 'warning');
          setParsedRows([]);
          return;
        }

        const headers = nonEmpty[0].map((h) => String(h ?? '').trim());
        const items = nonEmpty
          .slice(1)
          .map((row, idx) => ({ _idx: idx + 2, ...mapRowToProduct(row, headers) }))
          .filter((r) => r.sku || r.namaProduk);

        if (items.length === 0) {
          Swal.fire('Tidak Ada Data Valid', 'Kolom SKU dan Nama Produk tidak terbaca. Gunakan Template Excel.', 'warning');
        }
        setParsedRows(items);
      } catch (err) {
        Swal.fire('Gagal Membaca File', err.message || 'Pastikan file berformat .xlsx, .xls, atau .csv', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    const validItems = parsedRows.filter((r) => r.sku && r.namaProduk);
    if (validItems.length === 0) {
      Swal.fire('Tidak Ada Data Valid', 'Upload file Excel/CSV yang valid terlebih dahulu.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const res = await api.importProducts(validItems);
      Swal.fire({
        icon: 'success',
        title: 'Import SKU Berhasil!',
        text: `${res.inserted || 0} SKU baru ditambahkan, ${res.updated || 0} SKU diperbarui.`,
        timer: 2000,
        showConfirmButton: false,
      });
      if (onSuccess) await onSuccess();
      setParsedRows([]);
      setFileName('');
      onClose();
    } catch (err) {
      Swal.fire('Gagal Import', err.message || 'Terjadi kesalahan saat menyimpan SKU.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-[#0b1b36] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold leading-tight">
                Import / Update Data Produk & SKU (Excel / CSV)
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                SKU baru otomatis ditambahkan, SKU yang sudah ada otomatis diperbarui
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* STEP 1: DOWNLOAD TEMPLATE & UPLOAD */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-sky-950 text-xs">1. Download Template Excel</div>
                <p className="text-[11px] text-sky-800 mt-0.5">
                  Format kolom: SKU, SKU Induk, Nama Produk, Kategori, Varian, Ukuran, Bahan, Ongkos Potong, Harga, HPP, Stok, Min Stok, Status
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Template .xlsx</span>
              </button>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-extrabold text-emerald-950 text-xs">2. Upload File Excel / CSV</div>
                <p className="text-[11px] text-emerald-800 mt-0.5 truncate">
                  {fileName ? `File: ${fileName}` : 'Pilih file .xlsx, .xls, atau .csv yang sudah diisi'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {parsedRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setParsedRows([]);
                      setFileName('');
                    }}
                    className="p-2 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer"
                    title="Reset file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih File</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* PREVIEW SUMMARY */}
          {parsedRows.length > 0 && (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  + {summary.newCount} SKU Baru
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 font-bold text-[11px]">
                  ↻ {summary.updateCount} SKU Update
                </span>
                {summary.invalidCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold text-[11px] inline-flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {summary.invalidCount} Baris Tidak Valid (di-skip)
                  </span>
                )}
              </div>

              {/* PREVIEW TABLE */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="max-h-72 overflow-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#2b3a4a] text-white text-[10.5px] font-bold uppercase">
                        <th className="py-2 px-2 text-center w-16">Aksi</th>
                        <th className="py-2 px-2.5">SKU</th>
                        <th className="py-2 px-2.5">Nama Produk</th>
                        <th className="py-2 px-2.5">Varian / Ukuran</th>
                        <th className="py-2 px-2 text-right">Potong</th>
                        <th className="py-2 px-2 text-right">Harga</th>
                        <th className="py-2 px-2 text-right">HPP</th>
                        <th className="py-2 px-2 text-center">Stok</th>
                        <th className="py-2 px-2 text-center">Min</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.slice(0, 100).map((row, i) => {
                        const isValid = Boolean(row.sku && row.namaProduk);
                        const isUpdate = isValid && existingSkuSet.has(row.sku.toLowerCase());
                        return (
                          <tr key={`${row.sku}-${i}`} className={!isValid ? 'bg-rose-50/70' : ''}>
                            <td className="py-1.5 px-2 text-center">
                              {!isValid ? (
                                <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                  SKIP
                                </span>
                              ) : isUpdate ? (
                                <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 text-[10px] font-bold">
                                  UPDATE
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                  BARU
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono font-bold text-[#0284c7]">
                              {row.sku || '-'}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-slate-800">
                              {row.namaProduk || '-'}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-600">
                              {[row.varian, row.ukuran].filter(Boolean).join(' / ') || '-'}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              Rp {row.hargaPotong.toLocaleString('id-ID')}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              Rp {row.harga.toLocaleString('id-ID')}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-emerald-700">
                              Rp {row.hpp.toLocaleString('id-ID')}
                            </td>
                            <td className="py-1.5 px-2 text-center font-mono font-bold">
                              {row.stok}
                            </td>
                            <td className="py-1.5 px-2 text-center font-mono text-amber-700 font-bold">
                              {row.minStok || 0}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 100 && (
                  <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                    Menampilkan 100 dari {parsedRows.length} baris (semua baris valid akan diimport).
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500">
            Total siap import: <strong className="text-slate-800">{summary.validCount} SKU</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200 font-bold text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving || summary.validCount === 0}
              onClick={handleImport}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengimport...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Import {summary.validCount} SKU</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
