// src/views/print/PrintLabelsPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Layers, X, Loader2, AlertCircle } from 'lucide-react';
import QRCode from '../../components/common/QRCode';
import { api } from '../../services/api';
import { buildUnitQrValue } from '../../utils/qrLabel';

const PAPER_MODES = [
  { id: 'a4', label: 'A4 Grid 2 Kolom' },
  { id: 'thermal-50x30', label: 'Thermal 50×30mm' },
  { id: 'thermal-58', label: 'Thermal 58mm' },
];

const PAPER_STORAGE_KEY = 'konveksi_qr_paper_size';

function readInitialPaperMode() {
  try {
    const saved = localStorage.getItem(PAPER_STORAGE_KEY);
    if (PAPER_MODES.some((m) => m.id === saved)) return saved;
  } catch (_) {}
  return 'a4';
}

function getPrintCss(paperMode) {
  if (paperMode === 'thermal-50x30') {
    return `
      @media print {
        @page { size: 50mm 30mm; margin: 0; }
        html, body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
        #printable-labels-wrapper { padding: 0 !important; margin: 0 !important; }
        #printable-labels-sheet {
          display: block !important;
          width: 50mm !important;
          max-width: 50mm !important;
          margin: 0 !important;
          padding: 0 !important;
          gap: 0 !important;
        }
        .label-card-50x30 {
          width: 50mm !important;
          height: 30mm !important;
          padding: 1.5mm 2mm !important;
          margin: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
          break-after: page !important;
          page-break-after: always !important;
          overflow: hidden !important;
        }
        .label-card-50x30:last-child {
          break-after: auto !important;
          page-break-after: auto !important;
        }
      }
    `;
  }

  if (paperMode === 'thermal-58') {
    return `
      @media print {
        @page { size: 58mm auto; margin: 2mm; }
        html, body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
        #printable-labels-wrapper { padding: 0 !important; margin: 0 !important; }
        #printable-labels-sheet {
          display: block !important;
          width: 54mm !important;
          max-width: 54mm !important;
          margin: 0 auto !important;
          padding: 0 !important;
        }
        .label-card-58 {
          width: 54mm !important;
          box-shadow: none !important;
          border-left: none !important;
          border-right: none !important;
          border-top: none !important;
          border-radius: 0 !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
      }
    `;
  }

  return `
    @media print {
      @page { size: A4 portrait; margin: 8mm; }
      html, body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
      #printable-labels-wrapper { padding: 0 !important; margin: 0 !important; }
      #printable-labels-sheet {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
      }
      .label-card-a4 {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
    }
  `;
}

export default function PrintLabelsPage({ antreanId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [allAntrean, setAllAntrean] = useState([]);
  const [products, setProducts] = useState([]);
  const [includeSameSpk, setIncludeSameSpk] = useState(false);
  const [paperMode, setPaperMode] = useState(readInitialPaperMode);

  const handleChangePaperMode = (nextMode) => {
    setPaperMode(nextMode);
    try {
      localStorage.setItem(PAPER_STORAGE_KEY, nextMode);
    } catch (_) {}
  };

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [list, prods] = await Promise.all([
          api.getAntrean(),
          api.getProducts().catch(() => []),
        ]);

        if (!active) return;
        const safeList = Array.isArray(list) ? list : [];
        const safeProds = Array.isArray(prods) ? prods : [];
        setAllAntrean(safeList);
        setProducts(safeProds);

        const tokens = String(antreanId || '')
          .split(',')
          .map((s) => {
            try {
              return decodeURIComponent(s).trim();
            } catch (_) {
              return s.trim();
            }
          })
          .filter(Boolean);

        const seenIds = new Set();
        const matched = [];
        for (const token of tokens) {
          const found =
            safeList.find((a) => String(a.id) === token) ||
            safeList.find(
              (a) =>
                String(a.noAntrian || '').toLowerCase() === token.toLowerCase(),
            );
          if (found) {
            const key = String(found.id ?? found.noAntrian);
            if (!seenIds.has(key)) {
              seenIds.add(key);
              matched.push(found);
            }
          }
        }

        if (matched.length === 0) {
          setSelectedTargets([]);
          setError(`Data SPK "${antreanId}" tidak ditemukan.`);
        } else {
          setSelectedTargets(matched);
        }
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat data SPK.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [antreanId]);

  const isBatchMode = selectedTargets.length > 1;
  const primaryAntrean = selectedTargets[0] || null;

  // Produk lain dalam 1 SPK / 1 No. Reff PO (khusus mode single SPK)
  const siblingItems = useMemo(() => {
    if (!primaryAntrean || isBatchMode) return [];
    const reff = String(primaryAntrean.noReff || '').trim();
    if (!reff || reff === '-' || allAntrean.length === 0) return [primaryAntrean];
    const matched = allAntrean.filter(
      (a) => String(a.noReff || '').trim().toLowerCase() === reff.toLowerCase(),
    );
    return matched.length > 1 ? matched : [primaryAntrean];
  }, [primaryAntrean, isBatchMode, allAntrean]);

  const itemsToPrint = useMemo(() => {
    if (selectedTargets.length === 0) return [];
    if (isBatchMode) return selectedTargets;
    return includeSameSpk && siblingItems.length > 1 ? siblingItems : [primaryAntrean];
  }, [selectedTargets, isBatchMode, includeSameSpk, siblingItems, primaryAntrean]);

  // Generate 1 label QR unik per 1 Pcs produk
  const labels = useMemo(() => {
    const list = [];
    itemsToPrint.forEach((item) => {
      if (!item) return;
      const qty = Math.max(1, Number(item.qty) || 1);
      const prod = products.find((p) => p.sku === item.sku) || null;
      const noAntrian = item.noAntrian || `ANT-${item.id}`;
      const displayName =
        item.namaProduk || prod?.namaProduk || prod?.nama || item.sku || '-';
      const displaySku = item.sku || '-';

      for (let i = 1; i <= qty; i++) {
        list.push({
          key: `${item.id}-${item.sku}-${i}`,
          noAntrian,
          displayName,
          displaySku,
          pcsIndex: i,
          totalQty: qty,
          qrValue: buildUnitQrValue(item, i, qty),
        });
      }
    });
    return list;
  }, [itemsToPrint, products]);

  useEffect(() => {
    if (selectedTargets.length === 0) return;
    if (isBatchMode) {
      document.title = `Cetak Massal ${selectedTargets.length} SPK - ${labels.length} Label QR`;
    } else if (primaryAntrean) {
      const no = primaryAntrean.noAntrian || `ANT-${primaryAntrean.id}`;
      document.title = `Cetak Label QR - ${no}`;
    }
  }, [selectedTargets.length, isBatchMode, primaryAntrean, labels.length]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-2 text-slate-600 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
        <span className="font-semibold">Memuat label QR SPK...</span>
      </div>
    );
  }

  if (error || selectedTargets.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 p-6 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <p className="text-sm font-bold text-slate-800">
          {error || 'Data SPK tidak ditemukan.'}
        </p>
        <button
          type="button"
          onClick={() => window.close()}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer"
        >
          Tutup Tab
        </button>
      </div>
    );
  }

  const headerTitle = isBatchMode
    ? `Cetak Massal • ${selectedTargets.length} SPK • ${labels.length} Label QR`
    : `#${primaryAntrean?.noAntrian || `ANT-${primaryAntrean?.id}`} • ${labels.length} Label QR`;

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-900">
      <style>{getPrintCss(paperMode)}</style>

      {/* Toolbar Atas (Otomatis Hilang Saat Print) */}
      <div className="sticky top-0 z-20 bg-[#0b1b36] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-md print:hidden">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-black tracking-wide">
            {isBatchMode ? 'MASSAL' : 'SPK'}
          </span>
          <div>
            <div className="text-xs font-extrabold leading-tight">
              {headerTitle}
            </div>
            <div className="text-[10px] text-slate-300">
              QR unik per pcs (anti-tukar antar produk &amp; SPK)
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Pemilih Ukuran Kertas / Printer */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
            {PAPER_MODES.map((mode) => {
              const active = paperMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChangePaperMode(mode.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                    active
                      ? 'bg-[#0284c7] text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {!isBatchMode && siblingItems.length > 1 && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSameSpk}
                onChange={(e) => setIncludeSameSpk(e.target.checked)}
                className="rounded cursor-pointer"
              />
              <Layers className="w-3.5 h-3.5" />
              <span>Semua Produk 1 SPK ({siblingItems.length})</span>
            </label>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak ({labels.length} Label)</span>
          </button>

          <button
            type="button"
            onClick={() => window.close()}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      {/* Area Preview & Cetak Label QR */}
      <div id="printable-labels-wrapper" className="py-6 px-4 print:p-0">
        {paperMode === 'thermal-50x30' ? (
          <div
            id="printable-labels-sheet"
            className="flex flex-wrap justify-center gap-3 max-w-[780px] mx-auto"
          >
            {labels.map((lbl) => (
              <div
                key={lbl.key}
                className="label-card-50x30 bg-white border border-dashed border-slate-400 rounded-md shadow-xs flex items-center gap-1.5 overflow-hidden"
                style={{ width: '50mm', height: '30mm', padding: '1.5mm 2mm' }}
              >
                <div className="bg-white shrink-0 flex items-center justify-center">
                  <QRCode value={lbl.qrValue} size={86} includeMargin={true} />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-between h-full py-0.5 text-left">
                  <div className="flex items-center justify-between gap-1">
                    <span className="px-1 py-0.2 rounded bg-amber-600 text-white text-[6.5pt] font-extrabold leading-none">
                      SPK
                    </span>
                    <span className="font-mono text-[7pt] font-bold text-slate-600 leading-none">
                      {lbl.pcsIndex}/{lbl.totalQty}
                    </span>
                  </div>
                  <div className="font-mono font-extrabold text-[7pt] text-slate-900 leading-tight truncate">
                    #{lbl.noAntrian}
                  </div>
                  <div className="font-extrabold text-[7.5pt] text-slate-900 leading-tight line-clamp-2 break-words">
                    {lbl.displayName}
                  </div>
                  <div className="font-mono font-bold text-[6.5pt] text-slate-600 leading-tight truncate">
                    {lbl.displaySku}
                  </div>
                  <div className="text-[6.5pt] font-bold text-slate-500 leading-none">
                    Pcs #{lbl.pcsIndex}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : paperMode === 'thermal-58' ? (
          <div
            id="printable-labels-sheet"
            className="mx-auto bg-white shadow-sm border border-slate-200 print:border-none print:shadow-none"
            style={{ width: '54mm' }}
          >
            {labels.map((lbl) => (
              <div
                key={lbl.key}
                className="label-card-58 px-2 py-2.5 border-b border-dashed border-slate-400 flex flex-col items-center text-center"
              >
                <div className="w-full flex items-center justify-between mb-1">
                  <span className="px-1.5 py-0.5 rounded bg-amber-600 text-white text-[8.5pt] font-extrabold leading-none">
                    SPK
                  </span>
                  <span className="font-mono text-[8.5pt] font-bold text-slate-600 leading-none">
                    {lbl.pcsIndex}/{lbl.totalQty}
                  </span>
                </div>
                <div className="font-mono font-extrabold text-[9pt] text-slate-900 mb-1 break-all">
                  #{lbl.noAntrian}
                </div>
                <div className="bg-white p-0.5">
                  <QRCode value={lbl.qrValue} size={132} includeMargin={true} />
                </div>
                <div className="mt-1 font-extrabold text-[9.5pt] text-slate-900 leading-tight break-words">
                  {lbl.displayName}
                </div>
                <div className="mt-0.5 font-mono font-bold text-[8pt] text-slate-600 break-all">
                  {lbl.displaySku}
                </div>
                <div className="mt-0.5 text-[8pt] font-semibold text-slate-500">
                  Pcs #{lbl.pcsIndex}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            id="printable-labels-sheet"
            className="grid grid-cols-2 gap-4 max-w-[560px] mx-auto"
          >
            {labels.map((lbl) => (
              <div
                key={lbl.key}
                className="label-card-a4 bg-white border border-slate-300 border-t-4 border-t-amber-600 rounded-xl p-3 flex flex-col items-center text-center shadow-2xs"
              >
                {/* Baris Atas: SPK Badge + Urutan Pcs */}
                <div className="w-full flex items-center justify-between mb-1.5">
                  <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-extrabold tracking-wide">
                    SPK
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-500">
                    {lbl.pcsIndex}/{lbl.totalQty}
                  </span>
                </div>

                {/* Nomor SPK */}
                <div className="font-mono font-extrabold text-[11px] text-slate-900 mb-1.5">
                  #{lbl.noAntrian}
                </div>

                {/* QR Code Unik Per Pcs */}
                <div className="bg-white p-1">
                  <QRCode value={lbl.qrValue} size={136} includeMargin={true} />
                </div>

                {/* Nama Produk & SKU */}
                <div className="mt-1.5 font-extrabold text-xs text-slate-900 leading-tight break-words">
                  {lbl.displayName}
                </div>
                <div className="mt-0.5 font-mono font-bold text-[10px] text-slate-600">
                  {lbl.displaySku}
                </div>

                {/* Pcs Index */}
                <div className="mt-0.5 text-[10px] font-semibold text-slate-500">
                  Pcs #{lbl.pcsIndex}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
