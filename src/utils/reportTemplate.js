// src/utils/reportTemplate.js
// Template & CSS Variable standar untuk SEMUA laporan cetak (target="_blank")
// Ubah variabel warna/font/border di REPORT_THEME_VARS untuk mengubah tampilan seluruh laporan sekaligus.

export const REPORT_THEME_VARS = `
  :root {
    --report-font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
    --report-bg: #ffffff;
    --report-text: #111827;
    --report-title-size: 13px;
    --report-periode-size: 12px;
    --report-sub-size: 11px;
    --report-sub-color: #334155;

    --report-header-bg: #004a73;
    --report-header-bg-hover: #003958;
    --report-header-color: #ffffff;
    --report-header-font-size: 10.5px;

    --report-border-color: #1e293b;
    --report-body-bg: #ffffff;
    --report-row-hover-bg: #f8fafc;
    --report-cell-font-size: 11px;
    --report-cell-padding: 4px 7px;
    --report-header-padding: 5px 7px;

    --report-footer-bg: #e2e8f0;
    --report-footer-color: #0f172a;
    --report-footer-border: #0f172a;
  }
`;

export const FORMAL_REPORT_CSS = `
  ${REPORT_THEME_VARS}
  * { box-sizing: border-box; }
  body {
    font-family: var(--report-font-family);
    margin: 0;
    padding: 14px 18px;
    color: var(--report-text);
    background: var(--report-bg);
    font-size: var(--report-cell-font-size);
  }
  .report-header {
    margin-bottom: 10px;
  }
  .report-title {
    font-size: var(--report-title-size);
    font-weight: 700;
    text-transform: uppercase;
    margin: 0 0 2px 0;
    color: #000000;
    line-height: 1.3;
  }
  .report-periode {
    font-size: var(--report-periode-size);
    font-weight: 700;
    margin: 0 0 2px 0;
    color: #000000;
    line-height: 1.3;
  }
  .report-sub {
    font-size: var(--report-sub-size);
    font-weight: 600;
    margin: 0;
    color: var(--report-sub-color);
  }
  .table-wrap {
    width: 100%;
    overflow-x: auto;
  }
  table.formal-report-table,
  table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid var(--report-border-color);
    font-size: var(--report-cell-font-size);
    background: var(--report-body-bg);
  }
  th, td {
    border: 1px solid var(--report-border-color);
    padding: var(--report-cell-padding);
    white-space: nowrap;
  }
  thead th {
    background-color: var(--report-header-bg);
    color: var(--report-header-color);
    font-weight: 700;
    text-align: center;
    text-transform: uppercase;
    font-size: var(--report-header-font-size);
    letter-spacing: 0.2px;
    padding: var(--report-header-padding);
  }
  tbody td {
    background-color: var(--report-body-bg);
    color: var(--report-text);
    font-size: var(--report-cell-font-size);
  }
  tbody tr:hover td {
    background-color: var(--report-row-hover-bg);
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
    background-color: var(--report-footer-bg);
    font-weight: 700;
    color: var(--report-footer-color);
    border-top: 1.5px solid var(--report-footer-border);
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
    background: var(--report-header-bg);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.18);
  }
  .toolbar-btn:hover { background: var(--report-header-bg-hover); }
  .toolbar-btn.close { background: #64748b; }
  .toolbar-btn.close:hover { background: #475569; }
  @media print {
    @page { size: A4 landscape; margin: 8mm; }
    .toolbar-print { display: none !important; }
    body { padding: 0 !important; }
    table { font-size: 9.5px !important; }
    thead th {
      background-color: var(--report-header-bg) !important;
      color: var(--report-header-color) !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    tfoot td {
      background-color: var(--report-footer-bg) !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  }
`;

// Format angka akuntansi Indonesia: 5.170,00 (kosong jika 0 kecuali showZero = true)
export function fmtReportNum(val, showZero = false) {
  const n = Number(val || 0);
  if (!showZero && Math.abs(n) < 0.0001) return '';
  return n.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Format tanggal DD-MM-YYYY
export function fmtReportDate(dStr) {
  if (!dStr) return '';
  const s = String(dStr).slice(0, 10);
  const parts = s.split('-');
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return s;
}

// Format tanggal panjang Indonesia: "01 November 2026"
export function fmtReportDateLong(dStr) {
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

export function fmtReportPeriode(tglDari, tglSampai) {
  return `PERIODE ${fmtReportDateLong(tglDari)} s/d ${fmtReportDateLong(tglSampai)}`;
}

// Bangun HTML lengkap dokumen laporan siap cetak
export function buildFormalReportHtml({
  docTitle = 'LAPORAN',
  periodeText = '',
  subtitleText = '',
  tableHtml = '',
  extraCss = '',
}) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>
    ${FORMAL_REPORT_CSS}
    ${extraCss}
  </style>
</head>
<body>
  <div class="toolbar-print">
    <button class="toolbar-btn" onclick="window.print()">Cetak / PDF</button>
    <button class="toolbar-btn close" onclick="window.close()">Tutup</button>
  </div>
  <div class="report-header">
    <div class="report-title">${docTitle}</div>
    ${periodeText ? `<div class="report-periode">${periodeText}</div>` : ''}
    ${subtitleText ? `<div class="report-sub">${subtitleText}</div>` : ''}
  </div>
  <div class="table-wrap">
    ${tableHtml}
  </div>
</body>
</html>`;
}

// Buka dokumen laporan formal di tab baru (target="_blank")
export function openFormalReportWindow(options) {
  const html = buildFormalReportHtml(options);
  const printWin = window.open('', '_blank');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  }
}
