import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Boxes,
  FileSpreadsheet,
  Printer,
  Calendar,
  Package,
  Download,
  Warehouse,
  ChevronDown,
  X,
  TrendingUp,
  ChevronRight,
  ClipboardList,
  Search,
  Check,
  Layers,
} from 'lucide-react';

const REPORT_TABS = [
  { id: 'persediaan', label: 'Stok Gudang Jadi', icon: Boxes, title: 'REKAP STOK GUDANG JADI' },
  { id: 'rekap-persediaan', label: 'Rekap Persediaan', icon: FileSpreadsheet, title: 'REKAP PERSEDIAAN BARANG JADI' },
  { id: 'bahan-baku', label: 'Rekap Bahan Baku', icon: Layers, title: 'REKAP BAHAN BAKU' },
  { id: 'hasil-produksi', label: 'Hasil Produksi', icon: Package, title: 'REKAP HASIL PRODUKSI' },
  { id: 'rekap-pengeluaran', label: 'Rekap Pengeluaran', icon: TrendingUp, title: 'REKAP PENGELUARAN BARANG' },
  { id: 'realisasi-kiriman', label: 'Realisasi Kiriman', icon: ClipboardList, title: 'REKAP REALISASI KIRIMAN' },
];

// Format angka ala laporan akuntansi Indonesia: 5.170,00 (kosong jika 0)
function fmtNum(val, showZero = false) {
  const n = Number(val || 0);
  if (!showZero && Math.abs(n) < 0.0001) return '';
  return n.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Format tanggal DD-MM-YYYY
function fmtDateDDMMYYYY(dStr) {
  if (!dStr) return '';
  const s = String(dStr).slice(0, 10);
  const parts = s.split('-');
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return s;
}

// Format tanggal PERIODE: "01 November 2026"
function fmtDateLongIndo(dStr) {
  if (!dStr) return '';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const parts = String(dStr).slice(0, 10).split('-');
  if (parts.length === 3) {
    const day = parts[2].padStart(2, '0');
    const month = months[Math.max(0, Number(parts[1]) - 1)] || parts[1];
    return `${day} ${month} ${parts[0]}`;
  }
  return dStr;
}

function getDateOnly(val) {
  if (!val) return '';
  return String(val).slice(0, 10);
}

// CSS Formal Laporan persis format portal (#004a73 header, 1px solid #1e293b grid, compact white rows)
function buildFormalReportDocument({ docTitle, periodeText, subtitleText, tableHtml }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
      margin: 0;
      padding: 14px 18px;
      color: #111827;
      background: #ffffff;
      font-size: 11px;
    }
    .report-header {
      margin-bottom: 10px;
    }
    .report-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      margin: 0 0 2px 0;
      color: #000000;
      line-height: 1.3;
    }
    .report-periode {
      font-size: 12px;
      font-weight: 700;
      margin: 0 0 2px 0;
      color: #000000;
      line-height: 1.3;
    }
    .report-sub {
      font-size: 11px;
      font-weight: 600;
      margin: 0;
      color: #334155;
    }
    .table-wrap {
      width: 100%;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #1e293b;
      font-size: 11px;
      background: #ffffff;
    }
    th, td {
      border: 1px solid #1e293b;
      padding: 4px 7px;
      white-space: nowrap;
    }
    thead th {
      background-color: #004a73;
      color: #ffffff;
      font-weight: 700;
      text-align: center;
      text-transform: uppercase;
      font-size: 10.5px;
      letter-spacing: 0.2px;
      padding: 5px 7px;
    }
    tbody td {
      background-color: #ffffff;
      color: #111827;
      font-size: 11px;
    }
    tbody tr:hover td {
      background-color: #f8fafc;
    }
    td.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    td.ctr {
      text-align: center;
    }
    td.txt {
      text-align: left;
      white-space: normal;
    }
    tfoot td {
      background-color: #e2e8f0;
      font-weight: 700;
      color: #0f172a;
      border-top: 1.5px solid #0f172a;
    }
    .toolbar-print {
      position: fixed;
      top: 10px;
      right: 14px;
      display: flex;
      gap: 6px;
      z-index: 9999;
    }
    .toolbar-btn {
      border: none;
      border-radius: 5px;
      padding: 6px 12px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      color: #ffffff;
      background: #004a73;
      box-shadow: 0 2px 4px rgba(0,0,0,0.18);
    }
    .toolbar-btn:hover { background: #003958; }
    .toolbar-btn.close { background: #64748b; }
    .toolbar-btn.close:hover { background: #475569; }
    @media print {
      @page { size: A4 landscape; margin: 8mm; }
      .toolbar-print { display: none !important; }
      body { padding: 0 !important; }
      table { font-size: 9.5px !important; }
      thead th {
        background-color: #004a73 !important;
        color: #ffffff !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      tfoot td {
        background-color: #e2e8f0 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <button class="toolbar-btn" onclick="window.print()">Cetak / PDF</button>
    <button class="toolbar-btn close" onclick="window.close()">Tutup</button>
  </div>
  <div class="report-header">
    <div class="report-title">${docTitle}</div>
    <div class="report-periode">${periodeText}</div>
    ${subtitleText ? `<div class="report-sub">${subtitleText}</div>` : ''}
  </div>
  <div class="table-wrap">
    ${tableHtml}
  </div>
</body>
</html>`;
}

export default function LaporanStokGudang({
  products = [],
  mutasiGudangJadiList = [],
  categories = [],
  antreanList = [],
  bahan = [],
  mutasiList = [],
}) {
  const [activeTabLaporan, setActiveTabLaporan] = useState('persediaan');

  // Filter States
  const [selectedKategori, setSelectedKategori] = useState('');
  const [selectedSku, setSelectedSku] = useState('ALL');
  const [selectedBahanKode, setSelectedBahanKode] = useState('ALL');

  // Searchable Product Combobox State
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProductDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const firstDayOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const [tglDari, setTglDari] = useState(firstDayOfMonthStr);
  const [tglSampai, setTglSampai] = useState(todayStr);

  const activeTabMeta =
    REPORT_TABS.find((t) => t.id === activeTabLaporan) || REPORT_TABS[0];

  const filteredProductOptions = useMemo(() => {
    return products.filter((p) => {
      if (selectedKategori && p.kategori !== selectedKategori) return false;
      if (productSearchQuery.trim()) {
        const q = productSearchQuery.toLowerCase();
        const mSku = (p.sku || '').toLowerCase().includes(q);
        const mNama = (p.namaProduk || p.nama || '').toLowerCase().includes(q);
        const mVarian = (p.varian || '').toLowerCase().includes(q);
        const mKategori = (p.kategori || '').toLowerCase().includes(q);
        if (!mSku && !mNama && !mVarian && !mKategori) return false;
      }
      return true;
    });
  }, [products, selectedKategori, productSearchQuery]);

  const currentProduct = useMemo(() => {
    if (!selectedSku || selectedSku === 'ALL') return null;
    return products.find((p) => p.sku === selectedSku) || null;
  }, [products, selectedSku]);

  const productsToPrint = useMemo(() => {
    let list = products;
    if (selectedKategori) list = list.filter((p) => p.kategori === selectedKategori);
    if (selectedSku && selectedSku !== 'ALL') list = list.filter((p) => p.sku === selectedSku);
    return list;
  }, [products, selectedKategori, selectedSku]);

  const currentProductMutasiStok = useMemo(() => {
    if (!currentProduct) return 0;
    const mutasi = mutasiGudangJadiList.filter((m) => m.sku === currentProduct.sku);
    const masuk = mutasi
      .filter((m) => m.jenisMutasi === 'MASUK')
      .reduce((acc, m) => acc + Number(m.qty || 0), 0);
    const keluar = mutasi
      .filter((m) => m.jenisMutasi === 'KELUAR')
      .reduce((acc, m) => acc + Number(m.qty || 0), 0);
    const netMutasi = masuk - keluar;
    const masterStok = Number(currentProduct.stok || 0);
    return mutasi.length > 0 && netMutasi > 0 ? netMutasi : masterStok;
  }, [currentProduct, mutasiGudangJadiList]);

  // =========================================================================
  // BUILDER REPORT DATA & HTML (FORMAT SERAGAM #004a73 MULTI-LEVEL TABLE)
  // =========================================================================
  const generateReportPayload = () => {
    const periodeText = `PERIODE ${fmtDateLongIndo(tglDari)} s/d ${fmtDateLongIndo(tglSampai)}`;

    // -----------------------------------------------------------------------
    // 1. STOK GUDANG JADI (KARTU MUTASI HARIAN — PERSIS FORMAT REKAP BAHAN BAKAR)
    // -----------------------------------------------------------------------
    if (activeTabLaporan === 'persediaan') {
      const targetSkus = new Set(productsToPrint.map((p) => p.sku));
      const relevantMutasi = mutasiGudangJadiList.filter((m) => targetSkus.has(m.sku));

      // Harga rata-rata HPP produk terpilih
      const defaultPrice = currentProduct
        ? Number(currentProduct.hpp || currentProduct.harga || 0)
        : productsToPrint.length > 0
          ? productsToPrint.reduce((s, p) => s + Number(p.hpp || p.harga || 0), 0) /
            productsToPrint.length
          : 0;

      // Hitung saldo awal sebelum tglDari
      const beforeMutasi = relevantMutasi.filter((m) => {
        const d = getDateOnly(m.tgl || m.tanggal || m.createdAt);
        return d && d < tglDari;
      });
      const inRangeMutasi = relevantMutasi.filter((m) => {
        const d = getDateOnly(m.tgl || m.tanggal || m.createdAt);
        return d && d >= tglDari && d <= tglSampai;
      });

      let runningQty = beforeMutasi.reduce(
        (acc, m) => acc + (m.jenisMutasi === 'MASUK' ? Number(m.qty || 0) : -Number(m.qty || 0)),
        0,
      );
      if (beforeMutasi.length === 0 && inRangeMutasi.length === 0) {
        runningQty = productsToPrint.reduce((s, p) => s + Number(p.stok || 0), 0);
      }

      // Kelompokkan mutasi dalam rentang per tanggal
      const byDate = new Map();
      inRangeMutasi.forEach((m) => {
        const d = getDateOnly(m.tgl || m.tanggal || m.createdAt);
        if (!byDate.has(d)) {
          byDate.set(d, {
            masukUtamaQty: 0,
            masukUtamaVal: 0,
            masukLainQty: 0,
            masukLainVal: 0,
            keluarUtamaQty: 0,
            keluarUtamaVal: 0,
            keluarLainQty: 0,
            keluarLainVal: 0,
          });
        }
        const bucket = byDate.get(d);
        const qty = Number(m.qty || 0);
        const prod = products.find((p) => p.sku === m.sku);
        const unitPrice = Number(m.harga || prod?.hpp || prod?.harga || defaultPrice || 0);
        const ket = String(m.keterangan || m.sumber || '').toLowerCase();

        if (m.jenisMutasi === 'MASUK') {
          if (ket.includes('retur') || ket.includes('lain') || ket.includes('koreksi')) {
            bucket.masukLainQty += qty;
            bucket.masukLainVal += qty * unitPrice;
          } else {
            bucket.masukUtamaQty += qty;
            bucket.masukUtamaVal += qty * unitPrice;
          }
        } else {
          if (ket.includes('rusak') || ket.includes('lain') || ket.includes('koreksi') || ket.includes('sample')) {
            bucket.keluarLainQty += qty;
            bucket.keluarLainVal += qty * unitPrice;
          } else {
            bucket.keluarUtamaQty += qty;
            bucket.keluarUtamaVal += qty * unitPrice;
          }
        }
      });

      const dates = Array.from(byDate.keys()).sort();
      const rows = [];
      let runningPrice = defaultPrice;

      if (dates.length === 0) {
        const val = runningQty * runningPrice;
        rows.push({
          tanggal: fmtDateDDMMYYYY(tglDari),
          awalQty: runningQty,
          awalHarga: runningPrice,
          awalJml: val,
          m1Qty: 0, m1Harga: 0, m1Jml: 0,
          m2Qty: 0, m2Harga: 0, m2Jml: 0,
          k1Qty: 0, k1Harga: 0, k1Jml: 0,
          k2Qty: 0, k2Harga: 0, k2Jml: 0,
          akhirQty: runningQty,
          akhirHarga: runningPrice,
          akhirJml: val,
        });
      } else {
        dates.forEach((d) => {
          const b = byDate.get(d);
          const awalQty = runningQty;
          const awalHarga = runningPrice;
          const awalJml = awalQty * awalHarga;

          const m1Harga = b.masukUtamaQty > 0 ? b.masukUtamaVal / b.masukUtamaQty : 0;
          const m2Harga = b.masukLainQty > 0 ? b.masukLainVal / b.masukLainQty : 0;

          const totalPoolQty = awalQty + b.masukUtamaQty + b.masukLainQty;
          const totalPoolVal = awalJml + b.masukUtamaVal + b.masukLainVal;
          const avgPrice = totalPoolQty > 0 ? totalPoolVal / totalPoolQty : awalHarga;

          const k1Harga = b.keluarUtamaQty > 0 ? avgPrice : 0;
          const k1Jml = b.keluarUtamaQty * k1Harga;
          const k2Harga = b.keluarLainQty > 0 ? avgPrice : 0;
          const k2Jml = b.keluarLainQty * k2Harga;

          const akhirQty = totalPoolQty - b.keluarUtamaQty - b.keluarLainQty;
          const akhirHarga = avgPrice;
          const akhirJml = akhirQty * akhirHarga;

          rows.push({
            tanggal: fmtDateDDMMYYYY(d),
            awalQty, awalHarga, awalJml,
            m1Qty: b.masukUtamaQty, m1Harga, m1Jml: b.masukUtamaVal,
            m2Qty: b.masukLainQty, m2Harga, m2Jml: b.masukLainVal,
            k1Qty: b.keluarUtamaQty, k1Harga, k1Jml,
            k2Qty: b.keluarLainQty, k2Harga, k2Jml,
            akhirQty, akhirHarga, akhirJml,
          });

          runningQty = akhirQty;
          runningPrice = akhirHarga;
        });
      }

      const tot = rows.reduce(
        (acc, r) => ({
          m1Qty: acc.m1Qty + r.m1Qty, m1Jml: acc.m1Jml + r.m1Jml,
          m2Qty: acc.m2Qty + r.m2Qty, m2Jml: acc.m2Jml + r.m2Jml,
          k1Qty: acc.k1Qty + r.k1Qty, k1Jml: acc.k1Jml + r.k1Jml,
          k2Qty: acc.k2Qty + r.k2Qty, k2Jml: acc.k2Jml + r.k2Jml,
        }),
        { m1Qty: 0, m1Jml: 0, m2Qty: 0, m2Jml: 0, k1Qty: 0, k1Jml: 0, k2Qty: 0, k2Jml: 0 },
      );

      const subtitleText = currentProduct
        ? `PRODUK: ${currentProduct.sku} - ${currentProduct.namaProduk || currentProduct.nama} (${currentProduct.varian || '-'} / ${currentProduct.ukuran || '-'})`
        : selectedKategori
          ? `KATEGORI: ${selectedKategori.toUpperCase()}`
          : 'SEMUA PRODUK GUDANG JADI';

      const tableHtml = `
        <table>
          <thead>
            <tr>
              <th rowspan="3">TANGGAL</th>
              <th colspan="3" rowspan="2">SALDO AWAL</th>
              <th colspan="6">MASUK</th>
              <th colspan="6">KELUAR</th>
              <th colspan="3" rowspan="2">SALDO AKHIR</th>
            </tr>
            <tr>
              <th colspan="3">HASIL PRODUKSI</th>
              <th colspan="3">PENERIMAAN LAINNYA</th>
              <th colspan="3">PENJUALAN / KIRIM</th>
              <th colspan="3">PENGELUARAN LAINNYA</th>
            </tr>
            <tr>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `<tr>
                  <td class="ctr">${r.tanggal}</td>
                  <td class="num">${fmtNum(r.awalQty, true)}</td>
                  <td class="num">${fmtNum(r.awalHarga, true)}</td>
                  <td class="num">${fmtNum(r.awalJml, true)}</td>
                  <td class="num">${fmtNum(r.m1Qty)}</td>
                  <td class="num">${fmtNum(r.m1Harga)}</td>
                  <td class="num">${fmtNum(r.m1Jml)}</td>
                  <td class="num">${fmtNum(r.m2Qty)}</td>
                  <td class="num">${fmtNum(r.m2Harga)}</td>
                  <td class="num">${fmtNum(r.m2Jml)}</td>
                  <td class="num">${fmtNum(r.k1Qty)}</td>
                  <td class="num">${fmtNum(r.k1Harga)}</td>
                  <td class="num">${fmtNum(r.k1Jml)}</td>
                  <td class="num">${fmtNum(r.k2Qty)}</td>
                  <td class="num">${fmtNum(r.k2Harga)}</td>
                  <td class="num">${fmtNum(r.k2Jml)}</td>
                  <td class="num">${fmtNum(r.akhirQty, true)}</td>
                  <td class="num">${fmtNum(r.akhirHarga, true)}</td>
                  <td class="num">${fmtNum(r.akhirJml, true)}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td class="ctr">TOTAL</td>
              <td class="num"></td><td class="num"></td><td class="num"></td>
              <td class="num">${fmtNum(tot.m1Qty)}</td><td class="num"></td><td class="num">${fmtNum(tot.m1Jml)}</td>
              <td class="num">${fmtNum(tot.m2Qty)}</td><td class="num"></td><td class="num">${fmtNum(tot.m2Jml)}</td>
              <td class="num">${fmtNum(tot.k1Qty)}</td><td class="num"></td><td class="num">${fmtNum(tot.k1Jml)}</td>
              <td class="num">${fmtNum(tot.k2Qty)}</td><td class="num"></td><td class="num">${fmtNum(tot.k2Jml)}</td>
              <td class="num">${fmtNum(rows[rows.length - 1]?.akhirQty, true)}</td>
              <td class="num"></td>
              <td class="num">${fmtNum(rows[rows.length - 1]?.akhirJml, true)}</td>
            </tr>
          </tfoot>
        </table>
      `;

      const excelAoa = [
        [activeTabMeta.title],
        [periodeText],
        [subtitleText],
        [],
        [
          'TANGGAL',
          'SALDO AWAL QTY', 'SALDO AWAL HARGA', 'SALDO AWAL JUMLAH',
          'MASUK PRODUKSI QTY', 'MASUK PRODUKSI HARGA', 'MASUK PRODUKSI JUMLAH',
          'MASUK LAINNYA QTY', 'MASUK LAINNYA HARGA', 'MASUK LAINNYA JUMLAH',
          'KELUAR KIRIM QTY', 'KELUAR KIRIM HARGA', 'KELUAR KIRIM JUMLAH',
          'KELUAR LAINNYA QTY', 'KELUAR LAINNYA HARGA', 'KELUAR LAINNYA JUMLAH',
          'SALDO AKHIR QTY', 'SALDO AKHIR HARGA', 'SALDO AKHIR JUMLAH',
        ],
        ...rows.map((r) => [
          r.tanggal,
          r.awalQty, r.awalHarga, r.awalJml,
          r.m1Qty, r.m1Harga, r.m1Jml,
          r.m2Qty, r.m2Harga, r.m2Jml,
          r.k1Qty, r.k1Harga, r.k1Jml,
          r.k2Qty, r.k2Harga, r.k2Jml,
          r.akhirQty, r.akhirHarga, r.akhirJml,
        ]),
      ];

      return { docTitle: activeTabMeta.title, periodeText, subtitleText, tableHtml, excelAoa };
    }

    // -----------------------------------------------------------------------
    // 2. REKAP PERSEDIAAN (PER SKU — FORMAT MULTI-LEVEL SAMA PERSIS)
    // -----------------------------------------------------------------------
    if (activeTabLaporan === 'rekap-persediaan') {
      const rows = productsToPrint.map((p) => {
        const mut = mutasiGudangJadiList.filter((m) => m.sku === p.sku);
        const hpp = Number(p.hpp || p.harga || 0);
        const before = mut.filter((m) => getDateOnly(m.tgl || m.createdAt) < tglDari);
        const inRange = mut.filter((m) => {
          const d = getDateOnly(m.tgl || m.createdAt);
          return d >= tglDari && d <= tglSampai;
        });

        let awalQty = before.reduce(
          (acc, m) => acc + (m.jenisMutasi === 'MASUK' ? Number(m.qty || 0) : -Number(m.qty || 0)),
          0,
        );
        const masukQty = inRange
          .filter((m) => m.jenisMutasi === 'MASUK')
          .reduce((s, m) => s + Number(m.qty || 0), 0);
        const keluarQty = inRange
          .filter((m) => m.jenisMutasi === 'KELUAR')
          .reduce((s, m) => s + Number(m.qty || 0), 0);

        if (mut.length === 0) {
          awalQty = Number(p.stok || 0);
        }
        const akhirQty = awalQty + masukQty - keluarQty;

        return {
          sku: p.sku,
          nama: `${p.namaProduk || p.nama || '-'} (${p.varian || '-'} / ${p.ukuran || '-'})`,
          awalQty, awalHarga: hpp, awalJml: awalQty * hpp,
          masukQty, masukHarga: masukQty > 0 ? hpp : 0, masukJml: masukQty * hpp,
          keluarQty, keluarHarga: keluarQty > 0 ? hpp : 0, keluarJml: keluarQty * hpp,
          akhirQty, akhirHarga: hpp, akhirJml: akhirQty * hpp,
        };
      });

      const tot = rows.reduce(
        (acc, r) => ({
          awalQty: acc.awalQty + r.awalQty, awalJml: acc.awalJml + r.awalJml,
          masukQty: acc.masukQty + r.masukQty, masukJml: acc.masukJml + r.masukJml,
          keluarQty: acc.keluarQty + r.keluarQty, keluarJml: acc.keluarJml + r.keluarJml,
          akhirQty: acc.akhirQty + r.akhirQty, akhirJml: acc.akhirJml + r.akhirJml,
        }),
        { awalQty: 0, awalJml: 0, masukQty: 0, masukJml: 0, keluarQty: 0, keluarJml: 0, akhirQty: 0, akhirJml: 0 },
      );

      const subtitleText = selectedKategori
        ? `KATEGORI: ${selectedKategori.toUpperCase()}`
        : `TOTAL ${rows.length} SKU PRODUK`;

      const tableHtml = `
        <table>
          <thead>
            <tr>
              <th rowspan="2">NO</th>
              <th rowspan="2">SKU</th>
              <th rowspan="2">NAMA PRODUK &amp; VARIAN</th>
              <th colspan="3">SALDO AWAL</th>
              <th colspan="3">MASUK</th>
              <th colspan="3">KELUAR</th>
              <th colspan="3">SALDO AKHIR</th>
            </tr>
            <tr>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r, i) => `<tr>
                  <td class="ctr">${i + 1}</td>
                  <td class="txt">${r.sku}</td>
                  <td class="txt">${r.nama}</td>
                  <td class="num">${fmtNum(r.awalQty, true)}</td>
                  <td class="num">${fmtNum(r.awalHarga, true)}</td>
                  <td class="num">${fmtNum(r.awalJml, true)}</td>
                  <td class="num">${fmtNum(r.masukQty)}</td>
                  <td class="num">${fmtNum(r.masukHarga)}</td>
                  <td class="num">${fmtNum(r.masukJml)}</td>
                  <td class="num">${fmtNum(r.keluarQty)}</td>
                  <td class="num">${fmtNum(r.keluarHarga)}</td>
                  <td class="num">${fmtNum(r.keluarJml)}</td>
                  <td class="num">${fmtNum(r.akhirQty, true)}</td>
                  <td class="num">${fmtNum(r.akhirHarga, true)}</td>
                  <td class="num">${fmtNum(r.akhirJml, true)}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" class="ctr">TOTAL</td>
              <td class="num">${fmtNum(tot.awalQty, true)}</td><td class="num"></td><td class="num">${fmtNum(tot.awalJml, true)}</td>
              <td class="num">${fmtNum(tot.masukQty)}</td><td class="num"></td><td class="num">${fmtNum(tot.masukJml)}</td>
              <td class="num">${fmtNum(tot.keluarQty)}</td><td class="num"></td><td class="num">${fmtNum(tot.keluarJml)}</td>
              <td class="num">${fmtNum(tot.akhirQty, true)}</td><td class="num"></td><td class="num">${fmtNum(tot.akhirJml, true)}</td>
            </tr>
          </tfoot>
        </table>
      `;

      const excelAoa = [
        [activeTabMeta.title],
        [periodeText],
        [subtitleText],
        [],
        [
          'NO', 'SKU', 'NAMA PRODUK & VARIAN',
          'AWAL QTY', 'AWAL HARGA', 'AWAL JUMLAH',
          'MASUK QTY', 'MASUK HARGA', 'MASUK JUMLAH',
          'KELUAR QTY', 'KELUAR HARGA', 'KELUAR JUMLAH',
          'AKHIR QTY', 'AKHIR HARGA', 'AKHIR JUMLAH',
        ],
        ...rows.map((r, i) => [
          i + 1, r.sku, r.nama,
          r.awalQty, r.awalHarga, r.awalJml,
          r.masukQty, r.masukHarga, r.masukJml,
          r.keluarQty, r.keluarHarga, r.keluarJml,
          r.akhirQty, r.akhirHarga, r.akhirJml,
        ]),
      ];

      return { docTitle: activeTabMeta.title, periodeText, subtitleText, tableHtml, excelAoa };
    }

    // -----------------------------------------------------------------------
    // 3. REKAP BAHAN BAKU (PERSIS FORMAT REKAP BAHAN BAKAR!)
    // -----------------------------------------------------------------------
    if (activeTabLaporan === 'bahan-baku') {
      const selectedBahanObj =
        selectedBahanKode && selectedBahanKode !== 'ALL'
          ? bahan.find((b) => b.kodeBahan === selectedBahanKode)
          : null;

      // Flatten semua item mutasi bahan
      const flatItems = [];
      (mutasiList || []).forEach((h) => {
        const d = getDateOnly(h.tgl);
        const jenis = h.jenisMutasi;
        const ket = String(h.keterangan || '').toLowerCase();
        (h.items || []).forEach((it) => {
          const kode = it.kode_bahan || it.kodeBahan || '';
          if (selectedBahanObj && kode !== selectedBahanObj.kodeBahan) return;
          flatItems.push({
            tgl: d,
            jenis,
            ket,
            qty: Number(it.qty || 0),
            harga: Number(it.harga || 0),
            total: Number(it.total || Number(it.qty || 0) * Number(it.harga || 0)),
          });
        });
      });

      const defaultPrice = selectedBahanObj
        ? Number(selectedBahanObj.harga || 0)
        : bahan.length > 0
          ? bahan.reduce((s, b) => s + Number(b.harga || 0), 0) / bahan.length
          : 0;

      const beforeItems = flatItems.filter((x) => x.tgl && x.tgl < tglDari);
      const rangeItems = flatItems.filter((x) => x.tgl && x.tgl >= tglDari && x.tgl <= tglSampai);

      let runningQty = beforeItems.reduce(
        (acc, x) => acc + (x.jenis === 'MASUK' ? x.qty : -x.qty),
        0,
      );
      if (beforeItems.length === 0 && rangeItems.length === 0) {
        runningQty = selectedBahanObj
          ? Number(selectedBahanObj.stok || 0)
          : bahan.reduce((s, b) => s + Number(b.stok || 0), 0);
      }

      const byDate = new Map();
      rangeItems.forEach((x) => {
        if (!byDate.has(x.tgl)) {
          byDate.set(x.tgl, { m1q: 0, m1v: 0, m2q: 0, m2v: 0, k1q: 0, k1v: 0, k2q: 0, k2v: 0 });
        }
        const b = byDate.get(x.tgl);
        if (x.jenis === 'MASUK') {
          if (x.ket.includes('lain') || x.ket.includes('retur')) {
            b.m2q += x.qty;
            b.m2v += x.total || x.qty * defaultPrice;
          } else {
            b.m1q += x.qty;
            b.m1v += x.total || x.qty * defaultPrice;
          }
        } else {
          if (x.ket.includes('lain') || x.ket.includes('rusak')) {
            b.k2q += x.qty;
            b.k2v += x.total || x.qty * defaultPrice;
          } else {
            b.k1q += x.qty;
            b.k1v += x.total || x.qty * defaultPrice;
          }
        }
      });

      const dates = Array.from(byDate.keys()).sort();
      const rows = [];
      let runningPrice = defaultPrice;

      if (dates.length === 0) {
        rows.push({
          tanggal: fmtDateDDMMYYYY(tglDari),
          awalQty: runningQty, awalHarga: runningPrice, awalJml: runningQty * runningPrice,
          m1Qty: 0, m1Harga: 0, m1Jml: 0,
          m2Qty: 0, m2Harga: 0, m2Jml: 0,
          k1Qty: 0, k1Harga: 0, k1Jml: 0,
          k2Qty: 0, k2Harga: 0, k2Jml: 0,
          akhirQty: runningQty, akhirHarga: runningPrice, akhirJml: runningQty * runningPrice,
        });
      } else {
        dates.forEach((d) => {
          const b = byDate.get(d);
          const awalQty = runningQty;
          const awalHarga = runningPrice;
          const awalJml = awalQty * awalHarga;

          const m1Harga = b.m1q > 0 ? b.m1v / b.m1q : 0;
          const m2Harga = b.m2q > 0 ? b.m2v / b.m2q : 0;

          const poolQty = awalQty + b.m1q + b.m2q;
          const poolVal = awalJml + b.m1v + b.m2v;
          const avgPrice = poolQty > 0 ? poolVal / poolQty : awalHarga;

          const k1Harga = b.k1q > 0 ? avgPrice : 0;
          const k1Jml = b.k1q * k1Harga;
          const k2Harga = b.k2q > 0 ? avgPrice : 0;
          const k2Jml = b.k2q * k2Harga;

          const akhirQty = poolQty - b.k1q - b.k2q;
          const akhirHarga = avgPrice;
          const akhirJml = akhirQty * akhirHarga;

          rows.push({
            tanggal: fmtDateDDMMYYYY(d),
            awalQty, awalHarga, awalJml,
            m1Qty: b.m1q, m1Harga, m1Jml: b.m1v,
            m2Qty: b.m2q, m2Harga, m2Jml: b.m2v,
            k1Qty: b.k1q, k1Harga, k1Jml,
            k2Qty: b.k2q, k2Harga, k2Jml,
            akhirQty, akhirHarga, akhirJml,
          });
          runningQty = akhirQty;
          runningPrice = akhirHarga;
        });
      }

      const subtitleText = selectedBahanObj
        ? `BAHAN: ${selectedBahanObj.kodeBahan} - ${selectedBahanObj.namaBahan} (${selectedBahanObj.satuan})`
        : 'SEMUA BAHAN BAKU';

      const tableHtml = `
        <table>
          <thead>
            <tr>
              <th rowspan="3">TANGGAL</th>
              <th colspan="3" rowspan="2">SALDO AWAL</th>
              <th colspan="6">MASUK</th>
              <th colspan="6">KELUAR</th>
              <th colspan="3" rowspan="2">SALDO AKHIR</th>
            </tr>
            <tr>
              <th colspan="3">PEMBELIAN</th>
              <th colspan="3">PENERIMAAN LAINNYA</th>
              <th colspan="3">PEMAKAIAN</th>
              <th colspan="3">PEMAKAIAN LAINNYA</th>
            </tr>
            <tr>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
              <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `<tr>
                  <td class="ctr">${r.tanggal}</td>
                  <td class="num">${fmtNum(r.awalQty, true)}</td>
                  <td class="num">${fmtNum(r.awalHarga, true)}</td>
                  <td class="num">${fmtNum(r.awalJml, true)}</td>
                  <td class="num">${fmtNum(r.m1Qty)}</td>
                  <td class="num">${fmtNum(r.m1Harga)}</td>
                  <td class="num">${fmtNum(r.m1Jml)}</td>
                  <td class="num">${fmtNum(r.m2Qty)}</td>
                  <td class="num">${fmtNum(r.m2Harga)}</td>
                  <td class="num">${fmtNum(r.m2Jml)}</td>
                  <td class="num">${fmtNum(r.k1Qty)}</td>
                  <td class="num">${fmtNum(r.k1Harga)}</td>
                  <td class="num">${fmtNum(r.k1Jml)}</td>
                  <td class="num">${fmtNum(r.k2Qty)}</td>
                  <td class="num">${fmtNum(r.k2Harga)}</td>
                  <td class="num">${fmtNum(r.k2Jml)}</td>
                  <td class="num">${fmtNum(r.akhirQty, true)}</td>
                  <td class="num">${fmtNum(r.akhirHarga, true)}</td>
                  <td class="num">${fmtNum(r.akhirJml, true)}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;

      const excelAoa = [
        [activeTabMeta.title],
        [periodeText],
        [subtitleText],
        [],
        [
          'TANGGAL',
          'SALDO AWAL QTY', 'SALDO AWAL HARGA', 'SALDO AWAL JUMLAH',
          'PEMBELIAN QTY', 'PEMBELIAN HARGA', 'PEMBELIAN JUMLAH',
          'PENERIMAAN LAINNYA QTY', 'PENERIMAAN LAINNYA HARGA', 'PENERIMAAN LAINNYA JUMLAH',
          'PEMAKAIAN QTY', 'PEMAKAIAN HARGA', 'PEMAKAIAN JUMLAH',
          'PEMAKAIAN LAINNYA QTY', 'PEMAKAIAN LAINNYA HARGA', 'PEMAKAIAN LAINNYA JUMLAH',
          'SALDO AKHIR QTY', 'SALDO AKHIR HARGA', 'SALDO AKHIR JUMLAH',
        ],
        ...rows.map((r) => [
          r.tanggal,
          r.awalQty, r.awalHarga, r.awalJml,
          r.m1Qty, r.m1Harga, r.m1Jml,
          r.m2Qty, r.m2Harga, r.m2Jml,
          r.k1Qty, r.k1Harga, r.k1Jml,
          r.k2Qty, r.k2Harga, r.k2Jml,
          r.akhirQty, r.akhirHarga, r.akhirJml,
        ]),
      ];

      return { docTitle: activeTabMeta.title, periodeText, subtitleText, tableHtml, excelAoa };
    }

    // -----------------------------------------------------------------------
    // 4. HASIL PRODUKSI
    // -----------------------------------------------------------------------
    if (activeTabLaporan === 'hasil-produksi') {
      const targetSkus = new Set(productsToPrint.map((p) => p.sku));
      const rows = (antreanList || [])
        .filter((a) => {
          const d = getDateOnly(a.tglMasuk);
          if (d && (d < tglDari || d > tglSampai)) return false;
          if (selectedKategori || (selectedSku && selectedSku !== 'ALL')) {
            return targetSkus.has(a.sku);
          }
          return true;
        })
        .map((a) => {
          const qty = Number(a.qty || 0);
          const pass = Number(a.qtyPassQc || 0);
          const reject = Number(a.qtyRejectQc || 0);
          const hpp = Number(a.hppPerPcs || 0);
          return {
            tanggal: fmtDateDDMMYYYY(a.tglMasuk),
            noAntrian: a.noAntrian || '-',
            sku: a.sku || '-',
            nama: a.namaProduk || '-',
            varian: `${a.varian || '-'} / ${a.ukuran || '-'}`,
            qty,
            pass,
            reject,
            hpp,
            totalHpp: qty * hpp,
            status: a.status || '-',
          };
        });

      const totQty = rows.reduce((s, r) => s + r.qty, 0);
      const totPass = rows.reduce((s, r) => s + r.pass, 0);
      const totReject = rows.reduce((s, r) => s + r.reject, 0);
      const totHpp = rows.reduce((s, r) => s + r.totalHpp, 0);

      const subtitleText = `TOTAL ${rows.length} BATCH SPK PRODUKSI`;
      const tableHtml = `
        <table>
          <thead>
            <tr>
              <th rowspan="2">TANGGAL</th>
              <th rowspan="2">NO SPK</th>
              <th rowspan="2">SKU</th>
              <th rowspan="2">NAMA PRODUK</th>
              <th rowspan="2">VARIAN / UKURAN</th>
              <th colspan="3">HASIL PRODUKSI (PCS)</th>
              <th colspan="2">BIAYA HPP</th>
              <th rowspan="2">STATUS</th>
            </tr>
            <tr>
              <th>TARGET</th><th>PASS QC</th><th>REJECT</th>
              <th>HARGA / PCS</th><th>JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length === 0
                ? '<tr><td colspan="11" class="ctr">Tidak ada data produksi pada periode ini</td></tr>'
                : rows
                    .map(
                      (r) => `<tr>
                        <td class="ctr">${r.tanggal}</td>
                        <td class="txt">${r.noAntrian}</td>
                        <td class="txt">${r.sku}</td>
                        <td class="txt">${r.nama}</td>
                        <td class="txt">${r.varian}</td>
                        <td class="num">${fmtNum(r.qty, true)}</td>
                        <td class="num">${fmtNum(r.pass)}</td>
                        <td class="num">${fmtNum(r.reject)}</td>
                        <td class="num">${fmtNum(r.hpp)}</td>
                        <td class="num">${fmtNum(r.totalHpp)}</td>
                        <td class="ctr">${r.status}</td>
                      </tr>`,
                    )
                    .join('')
            }
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5" class="ctr">TOTAL</td>
              <td class="num">${fmtNum(totQty, true)}</td>
              <td class="num">${fmtNum(totPass)}</td>
              <td class="num">${fmtNum(totReject)}</td>
              <td class="num"></td>
              <td class="num">${fmtNum(totHpp)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      `;

      const excelAoa = [
        [activeTabMeta.title],
        [periodeText],
        [subtitleText],
        [],
        ['TANGGAL', 'NO SPK', 'SKU', 'NAMA PRODUK', 'VARIAN', 'TARGET', 'PASS QC', 'REJECT', 'HPP/PCS', 'JUMLAH HPP', 'STATUS'],
        ...rows.map((r) => [r.tanggal, r.noAntrian, r.sku, r.nama, r.varian, r.qty, r.pass, r.reject, r.hpp, r.totalHpp, r.status]),
      ];

      return { docTitle: activeTabMeta.title, periodeText, subtitleText, tableHtml, excelAoa };
    }

    // -----------------------------------------------------------------------
    // 5. REKAP PENGELUARAN & 6. REALISASI KIRIMAN
    // -----------------------------------------------------------------------
    const isRealisasi = activeTabLaporan === 'realisasi-kiriman';
    const targetSkus = new Set(productsToPrint.map((p) => p.sku));
    const keluarRows = (mutasiGudangJadiList || [])
      .filter((m) => {
        if (m.jenisMutasi !== 'KELUAR') return false;
        const d = getDateOnly(m.tgl || m.tanggal || m.createdAt);
        if (d && (d < tglDari || d > tglSampai)) return false;
        if (selectedKategori || (selectedSku && selectedSku !== 'ALL')) {
          return targetSkus.has(m.sku);
        }
        return true;
      })
      .map((m) => {
        const prod = products.find((p) => p.sku === m.sku);
        const qty = Number(m.qty || 0);
        const harga = Number(m.harga || prod?.harga || prod?.hpp || 0);
        return {
          tanggal: fmtDateDDMMYYYY(m.tgl || m.tanggal || m.createdAt),
          noBukti: m.noBukti || m.noReff || `OUT-${m.id}`,
          sku: m.sku || '-',
          nama: m.namaProduk || prod?.namaProduk || '-',
          keterangan: m.keterangan || m.tujuan || '-',
          qty,
          harga,
          jumlah: qty * harga,
        };
      });

    const totQty = keluarRows.reduce((s, r) => s + r.qty, 0);
    const totJml = keluarRows.reduce((s, r) => s + r.jumlah, 0);
    const subtitleText = `TOTAL ${keluarRows.length} TRANSAKSI ${isRealisasi ? 'KIRIMAN' : 'PENGELUARAN'}`;

    const tableHtml = `
      <table>
        <thead>
          <tr>
            <th rowspan="2">TANGGAL</th>
            <th rowspan="2">${isRealisasi ? 'NO RESI / BUKTI' : 'NO BUKTI'}</th>
            <th rowspan="2">SKU</th>
            <th rowspan="2">NAMA PRODUK</th>
            <th rowspan="2">KETERANGAN / TUJUAN</th>
            <th colspan="3">${isRealisasi ? 'REALISASI KIRIMAN' : 'PENGELUARAN'}</th>
          </tr>
          <tr>
            <th>QTY</th><th>HARGA</th><th>JUMLAH</th>
          </tr>
        </thead>
        <tbody>
          ${
            keluarRows.length === 0
              ? '<tr><td colspan="8" class="ctr">Tidak ada transaksi pada periode ini</td></tr>'
              : keluarRows
                  .map(
                    (r) => `<tr>
                      <td class="ctr">${r.tanggal}</td>
                      <td class="txt">${r.noBukti}</td>
                      <td class="txt">${r.sku}</td>
                      <td class="txt">${r.nama}</td>
                      <td class="txt">${r.keterangan}</td>
                      <td class="num">${fmtNum(r.qty, true)}</td>
                      <td class="num">${fmtNum(r.harga)}</td>
                      <td class="num">${fmtNum(r.jumlah)}</td>
                    </tr>`,
                  )
                  .join('')
          }
        </tbody>
        <tfoot>
          <tr>
            <td colspan="5" class="ctr">TOTAL</td>
            <td class="num">${fmtNum(totQty, true)}</td>
            <td class="num"></td>
            <td class="num">${fmtNum(totJml, true)}</td>
          </tr>
        </tfoot>
      </table>
    `;

    const excelAoa = [
      [activeTabMeta.title],
      [periodeText],
      [subtitleText],
      [],
      ['TANGGAL', isRealisasi ? 'NO RESI / BUKTI' : 'NO BUKTI', 'SKU', 'NAMA PRODUK', 'KETERANGAN', 'QTY', 'HARGA', 'JUMLAH'],
      ...keluarRows.map((r) => [r.tanggal, r.noBukti, r.sku, r.nama, r.keterangan, r.qty, r.harga, r.jumlah]),
    ];

    return { docTitle: activeTabMeta.title, periodeText, subtitleText, tableHtml, excelAoa };
  };

  const handleCetakTargetBlank = () => {
    const payload = generateReportPayload();
    const html = buildFormalReportDocument(payload);
    const printWin = window.open('', '_blank');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
    }
  };

  const handleDownloadExcel = () => {
    const payload = generateReportPayload();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(payload.excelAoa);
    XLSX.utils.book_append_sheet(wb, ws, activeTabMeta.label.slice(0, 30));
    const safeName = activeTabMeta.title.replace(/\s+/g, '_');
    XLSX.writeFile(wb, `${safeName}_${tglDari}_sd_${tglSampai}.xlsx`);
  };

  return (
    <div className="space-y-4 font-sans pb-10">
      {/* 1. TOP HEADER & BREADCRUMB */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">
            {activeTabMeta.label}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Laporan formal terstandar siap cetak &amp; export Excel (.xlsx).
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <Warehouse className="w-3.5 h-3.5 text-slate-400" />
          <span>Laporan</span>
          <ChevronRight className="w-3 h-3 text-slate-300" />
          <span className="text-slate-700 font-bold">{activeTabMeta.label}</span>
        </div>
      </div>

      {/* 2. LAYOUT FILTER (TAB KIRI + CARD FILTER KANAN) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Kolom Kiri: Tab Menu Laporan */}
        <div className="md:col-span-3 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="divide-y divide-slate-100 text-xs font-semibold">
            {REPORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTabLaporan === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabLaporan(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 text-[#004a73] font-bold border-l-4 border-[#004a73]'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#004a73]' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Card Filter Laporan */}
        <div className="md:col-span-9">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-[#004a73] text-white px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs">
                <activeTabMeta.icon className="w-4 h-4 text-white" />
                <span>{activeTabMeta.label}</span>
              </div>
              <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded">
                FORMAT TABEL AKUNTANSI
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5">
              {/* Filter Khusus Bahan Baku vs Produk */}
              {activeTabLaporan === 'bahan-baku' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Pilih Bahan Baku
                  </label>
                  <select
                    value={selectedBahanKode}
                    onChange={(e) => setSelectedBahanKode(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-[#004a73]"
                  >
                    <option value="ALL">-- Semua Bahan Baku ({bahan.length} Item) --</option>
                    {bahan.map((b) => (
                      <option key={b.id || b.kodeBahan} value={b.kodeBahan}>
                        {b.kodeBahan} - {b.namaBahan} ({b.satuan})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Kategori Produk
                    </label>
                    <select
                      value={selectedKategori}
                      onChange={(e) => {
                        setSelectedKategori(e.target.value);
                        setSelectedSku('ALL');
                      }}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-[#004a73]"
                    >
                      <option value="">Semua Kategori</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.nama}>
                          {c.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2" ref={dropdownRef}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Pilih Produk</span>
                      {currentProduct ? (
                        <span className="text-[10px] text-emerald-600 font-mono font-bold">
                          Stok: {currentProductMutasiStok} Pcs
                        </span>
                      ) : (
                        <span className="text-[10px] text-sky-700 font-mono font-bold">
                          Mencetak: {productsToPrint.length} Produk
                        </span>
                      )}
                    </label>

                    <div className="relative">
                      <div
                        onClick={() => setIsProductDropdownOpen((prev) => !prev)}
                        className="w-full h-9 px-3 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 flex items-center justify-between cursor-pointer hover:border-[#004a73] transition-colors shadow-2xs select-none"
                      >
                        <div className="flex items-center gap-2 truncate pr-2">
                          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {currentProduct ? (
                              <>
                                <strong className="text-[#004a73] font-mono">{currentProduct.sku}</strong>
                                <span className="text-slate-400 mx-1">|</span>
                                <span>{currentProduct.namaProduk || currentProduct.nama}</span>
                                <span className="text-slate-500 font-normal ml-1">
                                  - {currentProduct.varian} ({currentProduct.ukuran || 'All Size'})
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-700 font-bold">
                                -- Semua Produk ({productsToPrint.length} SKU) --
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {selectedSku && selectedSku !== 'ALL' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSku('ALL');
                                setProductSearchQuery('');
                              }}
                              className="p-0.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded"
                              title="Reset ke Semua Produk"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              isProductDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </div>

                      {isProductDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-slate-300 shadow-xl overflow-hidden font-sans">
                          <div className="p-2 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                            <Search className="w-4 h-4 text-[#004a73] shrink-0" />
                            <input
                              type="text"
                              autoFocus
                              value={productSearchQuery}
                              onChange={(e) => setProductSearchQuery(e.target.value)}
                              placeholder="Ketik SKU, nama produk, varian..."
                              className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
                            />
                            {productSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setProductSearchQuery('')}
                                className="text-slate-400 hover:text-slate-600 p-0.5"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                            <div
                              onClick={() => {
                                setSelectedSku('ALL');
                                setIsProductDropdownOpen(false);
                                setProductSearchQuery('');
                              }}
                              className={`p-2.5 flex items-center justify-between text-xs hover:bg-sky-50 cursor-pointer border-b border-slate-200 ${
                                selectedSku === 'ALL' ? 'bg-sky-50/90 font-bold text-[#004a73]' : 'text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Package className="w-4 h-4 text-sky-600 shrink-0" />
                                <span className="font-extrabold">-- Semua Produk (Seluruh Master) --</span>
                              </div>
                              {selectedSku === 'ALL' && <Check className="w-4 h-4 text-[#004a73] stroke-[3]" />}
                            </div>

                            {filteredProductOptions.map((p) => {
                              const isSelected = p.sku === selectedSku;
                              return (
                                <div
                                  key={p.id || p.sku}
                                  onClick={() => {
                                    setSelectedSku(p.sku);
                                    setIsProductDropdownOpen(false);
                                    setProductSearchQuery('');
                                  }}
                                  className={`p-2.5 flex items-center justify-between text-xs hover:bg-sky-50 cursor-pointer ${
                                    isSelected ? 'bg-sky-50/80 font-bold' : ''
                                  }`}
                                >
                                  <div className="flex flex-col min-w-0 pr-2">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono text-[10px] font-black text-sky-800 bg-sky-100/80 px-1.5 py-0.2 rounded border border-sky-300 shrink-0">
                                        {p.sku}
                                      </span>
                                      <span className="font-bold text-slate-900 truncate">
                                        {p.namaProduk || p.nama}
                                      </span>
                                    </div>
                                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                                      {p.kategori} • {p.varian} ({p.ukuran || 'All Size'})
                                    </div>
                                  </div>
                                  {isSelected && <Check className="w-4 h-4 text-[#004a73] stroke-[3] shrink-0" />}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Filter Rentang Tanggal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Dari Tanggal</span>
                  </label>
                  <input
                    type="date"
                    value={tglDari}
                    onChange={(e) => setTglDari(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-[#004a73]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Sampai Tanggal</span>
                  </label>
                  <input
                    type="date"
                    value={tglSampai}
                    onChange={(e) => setTglSampai(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-[#004a73]"
                  />
                </div>
              </div>

              {/* Tombol Cetak (Tab Baru) & Download Excel */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCetakTargetBlank}
                  className="flex-1 h-9.5 bg-[#004a73] hover:bg-[#003958] text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4 stroke-[2.5]" />
                  <span>Cetak {activeTabMeta.label}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="h-9.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="Download Laporan Format Excel (.xlsx)"
                >
                  <Download className="w-4 h-4" />
                  <span>Excel</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
