// src/views/desktop/antrean/CetakSpkModal.jsx
// Desktop: buka halaman cetak label di tab baru (target="_blank")
// Mobile (atau forceModal=true): tampilkan langsung sebagai Modal QR di layar
import React, { useEffect, useMemo, useState } from 'react';
import { X, Printer, Layers, QrCode } from 'lucide-react';
import QRCode from '../../../components/common/QRCode';
import { buildUnitQrValue, openPrintLabelsTab } from '../../../utils/qrLabel';

function isMobileScreen() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

export default function CetakSpkModal({
  isOpen,
  antrean,
  antreanList = [],
  products = [],
  onClose,
  forceModal = false,
}) {
  const [includeSameSpk, setIncludeSameSpk] = useState(false);
  const useModal = forceModal || isMobileScreen();

  useEffect(() => {
    if (isOpen && antrean && !useModal) {
      openPrintLabelsTab(antrean);
      if (onClose) onClose();
    }
  }, [isOpen, antrean, useModal, onClose]);

  useEffect(() => {
    if (isOpen) setIncludeSameSpk(false);
  }, [isOpen, antrean?.id]);

  const siblingItems = useMemo(() => {
    if (!antrean) return [];
    const reff = String(antrean.noReff || '').trim();
    if (!reff || reff === '-' || !Array.isArray(antreanList) || antreanList.length === 0) {
      return [antrean];
    }
    const matched = antreanList.filter(
      (a) => String(a.noReff || '').trim().toLowerCase() === reff.toLowerCase()
    );
    return matched.length > 1 ? matched : [antrean];
  }, [antrean, antreanList]);

  const itemsToShow = useMemo(() => {
    if (!antrean) return [];
    return includeSameSpk && siblingItems.length > 1 ? siblingItems : [antrean];
  }, [antrean, includeSameSpk, siblingItems]);

  const labels = useMemo(() => {
    const list = [];
    itemsToShow.forEach((item) => {
      const qty = Math.max(1, Number(item.qty) || 1);
      const prod = products.find((p) => p.sku === item.sku) || null;
      const noAntrian = item.noAntrian || `ANT-${item.id}`;
      const displayName = item.namaProduk || prod?.namaProduk || prod?.nama || item.sku || '-';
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
  }, [itemsToShow, products]);

  if (!isOpen || !antrean || !useModal) return null;

  const noAntrian = antrean.noAntrian || `ANT-${antrean.id}`;

  return (
    <div
      className="fixed inset-0 z-[999] bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md max-h-[90vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="bg-[#0b1b36] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                #{noAntrian}
              </div>
              <div className="text-[10px] text-slate-300">
                {labels.length} Label QR Unik per Pcs
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toggle Semua Produk 1 SPK */}
        {siblingItems.length > 1 && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between shrink-0">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSameSpk}
                onChange={(e) => setIncludeSameSpk(e.target.checked)}
                className="rounded cursor-pointer"
              />
              <Layers className="w-3.5 h-3.5 text-amber-700" />
              <span>Tampilkan semua produk 1 SPK ({siblingItems.length})</span>
            </label>
          </div>
        )}

        {/* Daftar QR Code */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {labels.map((lbl) => (
            <div
              key={lbl.key}
              className="bg-white border border-slate-200 border-t-4 border-t-amber-600 rounded-2xl p-4 flex flex-col items-center text-center shadow-xs"
            >
              <div className="w-full flex items-center justify-between mb-1.5">
                <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-extrabold">
                  SPK
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-500">
                  {lbl.pcsIndex}/{lbl.totalQty}
                </span>
              </div>

              <div className="font-mono font-extrabold text-xs text-slate-900 mb-2">
                #{lbl.noAntrian}
              </div>

              <div className="bg-white p-1.5 rounded-xl border border-slate-100">
                <QRCode value={lbl.qrValue} size={172} includeMargin={true} />
              </div>

              <div className="mt-2 font-extrabold text-sm text-slate-900 leading-tight">
                {lbl.displayName}
              </div>
              <div className="mt-0.5 font-mono font-bold text-[11px] text-slate-600">
                {lbl.displaySku}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                Pcs #{lbl.pcsIndex}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Modal */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openPrintLabelsTab(antrean)}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Buka Halaman Cetak</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
