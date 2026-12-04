// src/utils/excelImport.js
// Helper import & export template Excel (.xlsx / .xls) & CSV/TSV untuk Permintaan Produksi SPK

export function parseIndoDateToIso(str) {
  if (!str) return null;
  if (str instanceof Date && !Number.isNaN(str.getTime())) {
    return str.toISOString().slice(0, 10);
  }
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
    const mm = months[m[2].toLowerCase().slice(0, 3)];
    if (mm) return `${m[3]}-${mm}-${dd}`;
  }
  return null;
}

// Parse array 2 dimensi (baris x kolom) dari Excel atau CSV/TSV
export function parseRows2D(matrix = []) {
  const cleanRows = (matrix || [])
    .map((row) => (Array.isArray(row) ? row.map((c) => String(c ?? '').trim()) : []))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanRows.length === 0) return [];

  const firstCells = cleanRows[0];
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

  const dataRows = hasHeader ? cleanRows.slice(1) : cleanRows;
  const parsed = [];

  for (const cells of dataRows) {
    const sku = String(cells[skuIdx] || '').trim();
    if (!sku) continue;
    const rawQty = String(cells[qtyIdx] || '1').replace(/[^0-9.,]/g, '').replace(',', '.');
    const qty = Math.max(1, Math.round(Number(rawQty) || 1));
    const resi = resiIdx >= 0 ? String(cells[resiIdx] || '').trim() : '';
    const deadlineRaw = deadlineIdx >= 0 ? String(cells[deadlineIdx] || '').trim() : '';
    parsed.push({
      sku,
      qty,
      resi,
      deadlineIso: parseIndoDateToIso(deadlineRaw),
    });
  }

  return parsed;
}

// Parse teks paste dari Excel (TSV) atau CSV (koma / titik-koma)
export function parseImportText(rawText) {
  const lines = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^sep\s*=/i.test(l));

  if (lines.length === 0) return [];

  const firstLine = lines[0];
  let sep = ',';
  if (firstLine.includes('\t')) sep = '\t';
  else if (firstLine.split(';').length > firstLine.split(',').length) sep = ';';

  const matrix = lines.map((line) =>
    line.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, '').trim())
  );

  return parseRows2D(matrix);
}

// Baca file upload: dukung .xlsx, .xls, .csv, .tsv, .txt
export async function parseImportFile(file) {
  if (!file) return [];
  const name = (file.name || '').toLowerCase();

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
    return parseRows2D(matrix);
  }

  const text = await file.text();
  return parseImportText(text);
}

// Download Template Excel (.xlsx) asli dengan 5 kolom terpisah rapi
export async function downloadExcelTemplate() {
  const rows = [
    ['Waktu Kedaluwarsa', 'Waktu Cetak', 'Nomor Resi', 'SKU Gudang', 'Jumlah'],
    ['06 Des 2026 23:59', '01 Des 2026 13:07', 'JY2451105473', 'ARU-MAHO-STANDAR', 1],
    ['07 Des 2026 23:59', '02 Des 2026 13:34', 'JY2419438924', 'ARU-MAHO-STANDAR', 2],
    ['03 Des 2026 23:59', '03 Des 2026 13:20', 'SPXID06575613928C', 'ARU-MAHO-JUMBO', 1],
  ];

  try {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 20 }, // Waktu Kedaluwarsa
      { wch: 20 }, // Waktu Cetak
      { wch: 24 }, // Nomor Resi
      { wch: 24 }, // SKU Gudang
      { wch: 10 }, // Jumlah
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Permintaan');
    XLSX.writeFile(wb, 'template_import_permintaan_spk.xlsx');
  } catch (err) {
    // Fallback CSV dengan sep=; agar Excel Indonesia tetap pisah 5 kolom
    const csv = 'sep=;\n' + rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_import_permintaan_spk.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
