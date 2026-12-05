// src/views/mobile/DetailPermintaanModalMobile.jsx
import React, { useEffect, useState } from 'react';
import {
  X,
  Shirt,
  QrCode,
  Share2,
  Calendar,
  Clock,
  Flame,
  Boxes,
  ZoomIn,
  ArrowRight,
  Scissors,
  ShieldCheck,
  PackageCheck,
  FileText,
} from 'lucide-react';

export default function DetailPermintaanModalMobile({
  isOpen,
  item,
  product = null,
  onClose,
  onOpenQr,
  onShare,
  onNextStatus,
  nextActionLabel = '',
}) {
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setIsZoomed(false);
  }, [isOpen, item?.id]);

  if (!isOpen || !item) return null;

  const imgSrc = item.gambarProduk || product?.gambar || '';
  const swatchColor = product?.warnaHex || '#0f172a';
  const status = item.status || 'Menunggu Cutting';
  const isUrgent = item.prioritas === 'Urgent';

  let kebutuhanBahan = [];
  if (Array.isArray(item.kebutuhanBahan)) {
    kebutuhanBahan = item.kebutuhanBahan;
  } else if (typeof item.kebutuhanBahan === 'string' && item.kebutuhanBahan.trim()) {
    try {
      const parsed = JSON.parse(item.kebutuhanBahan);
      if (Array.isArray(parsed)) kebutuhanBahan = parsed;
    } catch (_) {}
  }

  const getStatusClass = (st) => {
    switch (st) {
      case 'Menunggu Cutting':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Proses Cutting':
      case 'Sedang Diproses':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'Proses Jahit':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Proses QC':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Proses Finishing':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const hasDivisiInfo =
    item.timCutting || item.timJahit || item.timQc || item.timFinishing;

  return (
    <>
      <div
        className="fixed inset-0 z-[950] bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in font-sans"
        onClick={onClose}
      >
        <div
          className="bg-white w-full sm:max-w-md max-h-[92vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <div className="bg-[#0b1b36] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Detail Permintaan Produksi
              </div>
              <div className="font-mono font-black text-xs text-white truncate">
                {item.noAntrian || `ANT-${item.id}`}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {/* 1. Foto Produk Hero */}
            {imgSrc ? (
              <div
                onClick={() => setIsZoomed(true)}
                className="relative bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs cursor-zoom-in group"
              >
                <img
                  src={imgSrc}
                  alt={item.namaProduk || item.sku}
                  className="w-full max-h-60 object-contain bg-slate-100 mx-auto"
                />
                <div className="absolute bottom-2 right-2 px-2 py-1 rounded-full bg-slate-900/75 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-xs">
                  <ZoomIn className="w-3 h-3" />
                  <span>Tap untuk perbesar</span>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-4 flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-slate-200 shadow-2xs"
                  style={{ backgroundColor: swatchColor }}
                >
                  <Shirt
                    className="w-6 h-6"
                    style={{ color: swatchColor === '#ffffff' ? '#0f172a' : '#ffffff' }}
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-700">
                    Belum ada gambar produk
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    Tambahkan foto di Master Produk agar tampil saat diklik.
                  </div>
                </div>
              </div>
            )}

            {/* 2. Identitas & Status */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${getStatusClass(status)}`}>
                  {status}
                </span>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                      isUrgent
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : item.prioritas === 'Low'
                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                          : 'bg-sky-50 text-sky-800 border-sky-200'
                    }`}
                  >
                    {isUrgent && <Flame className="w-3 h-3 text-rose-600" />}
                    <span>{item.prioritas || 'Normal'}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                    {item.sumberPermintaan || 'Marketplace'}
                  </span>
                </div>
              </div>

              {item.noReff && item.noReff !== '-' && (
                <div className="text-[11px] text-slate-500 font-mono">
                  Reff / Resi: <strong className="text-slate-800">{item.noReff}</strong>
                </div>
              )}
            </div>

            {/* 3. Info Produk & Target */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono font-bold text-[11px] text-[#0284c7]">
                    {item.sku || '-'}
                  </div>
                  <h3 className="font-black text-sm text-slate-900 leading-snug">
                    {item.namaProduk || product?.namaProduk || '-'}
                  </h3>
                </div>
                <div className="text-right shrink-0 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-xl">
                  <div className="text-[9.5px] font-bold text-sky-700 uppercase">Target</div>
                  <div className="font-mono font-black text-sm text-sky-900 leading-tight">
                    {Number(item.qty || 0).toLocaleString('id-ID')} <span className="text-[10px] font-semibold">Pcs</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Kategori</span>
                  <span className="font-bold text-slate-800">{item.kategori || product?.kategori || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Varian / Ukuran</span>
                  <span className="font-bold text-slate-800">
                    {item.varian || product?.varian || '-'} ({item.ukuran || product?.ukuran || '-'})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div>
                    <span className="text-slate-400 block text-[9.5px]">Tgl Masuk</span>
                    <span className="font-mono font-bold text-slate-800">{item.tglMasuk || '-'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <div>
                    <span className="text-slate-400 block text-[9.5px]">Deadline</span>
                    <span className="font-mono font-bold text-amber-700">{item.deadline || '-'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Catatan */}
            {item.catatan && (
              <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-slate-600 uppercase mb-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Catatan</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{item.catatan}</p>
              </div>
            )}

            {/* 5. Kebutuhan Bahan */}
            {kebutuhanBahan.length > 0 && (
              <div className="bg-amber-50/90 rounded-2xl border border-amber-200 p-3 space-y-1.5">
                <div className="font-black text-amber-950 flex items-center gap-1.5 text-[11px]">
                  <Boxes className="w-3.5 h-3.5 text-amber-700" />
                  <span>Kebutuhan Bahan ({kebutuhanBahan.length} Item)</span>
                </div>
                <div className="space-y-1 divide-y divide-amber-200/60 text-[11px]">
                  {kebutuhanBahan.map((b, idx) => {
                    const qtyPerPcs = Number(b.qtyPerPcs ?? b.qty ?? 0);
                    const total = b.totalKebutuhan || Number((qtyPerPcs * (Number(item.qty) || 0)).toFixed(2));
                    return (
                      <div key={idx} className="flex items-center justify-between pt-1">
                        <span className="font-bold text-slate-800 truncate pr-2">• {b.namaBahan}</span>
                        <span className="font-mono text-slate-700 shrink-0">
                          {qtyPerPcs} {b.satuan}/pc • <strong>{total} {b.satuan}</strong>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. Progres Divisi */}
            {hasDivisiInfo && (
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5 shadow-2xs text-[11px]">
                <div className="font-extrabold text-slate-600 uppercase text-[10.5px] mb-1">
                  Progres Divisi
                </div>
                {item.timCutting && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Scissors className="w-3 h-3 text-blue-600" /> Cutting
                    </span>
                    <span className="font-bold text-slate-800">{item.timCutting} ({item.tglSerahCutting || '-'})</span>
                  </div>
                )}
                {item.timJahit && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Shirt className="w-3 h-3 text-purple-600" /> Jahit
                    </span>
                    <span className="font-bold text-slate-800">{item.timJahit} ({item.tglSerahJahit || '-'})</span>
                  </div>
                )}
                {item.timQc && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <ShieldCheck className="w-3 h-3 text-teal-600" /> QC
                    </span>
                    <span className="font-bold text-slate-800">{item.timQc} ({item.tglSerahQc || '-'})</span>
                  </div>
                )}
                {item.timFinishing && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <PackageCheck className="w-3 h-3 text-emerald-600" /> Finishing
                    </span>
                    <span className="font-bold text-slate-800">{item.timFinishing} ({item.tglSerahFinishing || '-'})</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Footer Action Bar */}
          <div className="px-3.5 py-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
            {onOpenQr && (
              <button
                type="button"
                onClick={() => onOpenQr(item)}
                className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs flex items-center gap-1 cursor-pointer active:scale-95"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR</span>
              </button>
            )}

            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs flex items-center gap-1 cursor-pointer active:scale-95"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            )}

            {nextActionLabel && onNextStatus && (
              <button
                type="button"
                onClick={() => onNextStatus(item)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#004a73] hover:bg-[#003958] text-white font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs"
              >
                <span>{nextActionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`py-2 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer ${
                !nextActionLabel ? 'ml-auto' : ''
              }`}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Overlay */}
      {isZoomed && imgSrc && (
        <div
          className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setIsZoomed(false)}
            className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={imgSrc}
            alt={item.namaProduk || item.sku}
            className="max-w-full max-h-[88vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
