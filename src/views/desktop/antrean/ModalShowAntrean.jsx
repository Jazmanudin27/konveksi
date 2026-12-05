import React from 'react';
import {
  X,
  ArrowLeft,
  Scissors,
  Pencil,
  ReceiptText,
  Calendar,
  Shirt,
  ShieldCheck,
  CheckCircle2,
  PackageCheck,
  RotateCcw,
  Warehouse,
  Send,
  Share2,
  Layers,
  Coins,
  Boxes,
} from 'lucide-react';
import SewingMachineIcon from './SewingMachineIcon';
import ShareTrackingModal from '../../../components/common/ShareTrackingModal';

function getDisplayStatus(status) {
  if (status === 'Sedang Diproses') return 'Proses Cutting';
  if (status === 'Menunggu Penerimaan Gudang') return 'Selesai';
  return status || 'Menunggu Cutting';
}

function getStatusBadgeClass(status) {
  if (status === 'Menunggu Cutting' || status === 'Draft') {
    return 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]';
  }
  if (status === 'Proses Cutting' || status === 'Sedang Diproses') {
    return 'bg-[#eff6ff] text-[#0284c7] border-[#bae6fd]';
  }
  if (status === 'Proses Jahit') {
    return 'bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]';
  }
  if (status === 'Proses QC') {
    return 'bg-[#f0fdfa] text-[#0f766e] border-[#99f6e4]';
  }
  if (
    status === 'Proses Finishing' ||
    status === 'Selesai' ||
    status === 'Selesai Gudang' ||
    status === 'Menunggu Penerimaan Gudang' ||
    status === 'Menunggu Approval Gudang'
  ) {
    return 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]';
  }
  return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]';
}

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-xs leading-tight">
      <span className="text-slate-500 font-medium shrink-0">{label}</span>
      <div
        className={`text-right font-semibold text-slate-800 break-words min-w-0 ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function StageField({ label, value, mono = false, valueClass = 'text-slate-800' }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 border-b border-slate-100 last:border-b-0 text-[13px]">
      <span className="text-slate-500 font-medium shrink-0">{label}</span>
      <span
        className={`text-right font-bold truncate ${mono ? 'font-mono' : ''} ${valueClass}`}
      >
        {value}
      </span>
    </div>
  );
}

export default function ModalShowAntrean({
  antrean,
  products = [],
  onClose,
  onEdit,
  onSerahCutting,
  onSerahJahit,
  onSerahQc,
  onSerahFinishing,
  onSelesaiFinishing,
  onRollbackTahap,
}) {
  const [isShareOpen, setIsShareOpen] = React.useState(false);
  const [activeCostTab, setActiveCostTab] = React.useState('bahan');

  const prod = React.useMemo(() => {
    if (!antrean?.sku) return null;
    return products.find((p) => p.sku === antrean.sku) || null;
  }, [products, antrean?.sku]);

  const kebutuhanBahanList = React.useMemo(() => {
    if (!antrean?.kebutuhanBahan) return [];
    if (Array.isArray(antrean.kebutuhanBahan)) return antrean.kebutuhanBahan;
    if (typeof antrean.kebutuhanBahan === 'string') {
      try {
        const parsed = JSON.parse(antrean.kebutuhanBahan);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }
    return [];
  }, [antrean?.kebutuhanBahan]);

  // Kalkulasi HPP Otomatis untuk tampilan detail antrean
  const hppShowData = React.useMemo(() => {
    const qtyTarget = Math.max(1, Number(antrean?.qty) || 1);

    // Total Biaya Bahan
    const totalBahan = kebutuhanBahanList.reduce((acc, curr) => {
      const q = Number(curr.qty) || 0;
      const h = Number(curr.hargaSatuan) || 0;
      return acc + q * h;
    }, 0);

    // Upah Borongan (Cutting, Jahit, Finishing) - guard MySQL "0.00" truthy strings
    const rawCut = Number(antrean?.totalBiayaCutting || 0);
    const rawJht = Number(antrean?.totalBiayaJahit || 0);
    const rawFin = Number(antrean?.totalBiayaFinishing || 0);
    const tarifCut = Number(antrean?.tarifCutting || 0) || 1500;
    const tarifJht = Number(antrean?.tarifJahit || 0) || 3500;
    const tarifFin = Number(antrean?.tarifFinishing || 0) || 1000;

    const biayaCut = rawCut > 0 ? rawCut : qtyTarget * tarifCut;
    const biayaJht = rawJht > 0 ? rawJht : qtyTarget * tarifJht;
    const biayaFin = rawFin > 0 ? rawFin : qtyTarget * tarifFin;
    const totalUpah = biayaCut + biayaJht + biayaFin;

    // Total HPP & HPP Per Pcs
    const rawTotalHpp = Number(antrean?.totalHpp || 0);
    const totalHpp = rawTotalHpp > 0 ? rawTotalHpp : totalBahan + totalUpah;
    const rawHppPerPcs = Number(antrean?.hppPerPcs || 0);
    const hppPerPcs =
      rawHppPerPcs > 0 ? rawHppPerPcs : Math.round(totalHpp / qtyTarget);

    // Profit & Margin jika ada harga produk
    const hargaJual = Number(prod?.harga || 0);
    const profitPerPcs = hargaJual > 0 ? hargaJual - hppPerPcs : 0;
    const marginPersen =
      hargaJual > 0 ? Math.round((profitPerPcs / hargaJual) * 100) : 0;

    return {
      totalBahan,
      biayaCut,
      biayaJht,
      biayaFin,
      totalUpah,
      totalHpp,
      hppPerPcs,
      hargaJual,
      profitPerPcs,
      marginPersen,
    };
  }, [antrean, kebutuhanBahanList, prod]);

  if (!antrean) return null;

  const isUrgent = antrean.prioritas === 'Urgent';
  const productImage = antrean.gambarProduk || prod?.gambar || '';
  const displayStatus = getDisplayStatus(antrean.status);
  const displayName = antrean.namaProduk || prod?.namaProduk || prod?.nama || '-';
  const displayCategory = antrean.kategori || prod?.kategori || '-';
  const displayVarian = antrean.varian || prod?.varian || 'Polos';
  const displayUkuran = antrean.ukuran || prod?.ukuran || '';
  const displayBahanUtama = antrean.skuBahan || prod?.skuBahan || prod?.sku_bahan || '-';

  // Logika Visibilitas: Sembunyikan tahap yang belum saatnya / belum diserahkan
  const showCutting = Boolean(
    antrean.tglSerahCutting ||
      antrean.status === 'Menunggu Cutting' ||
      antrean.status === 'Proses Cutting' ||
      antrean.status === 'Sedang Diproses'
  );

  const showJahit = Boolean(
    antrean.tglSerahJahit ||
      (antrean.tglSerahCutting &&
        (antrean.status === 'Proses Cutting' ||
          antrean.status === 'Sedang Diproses' ||
          antrean.status === 'Proses Jahit'))
  );

  const showQc = Boolean(
    antrean.tglSerahQc ||
      (antrean.tglSerahJahit &&
        (antrean.status === 'Proses Jahit' || antrean.status === 'Proses QC'))
  );

  const showFinishing = Boolean(
    antrean.tglSerahFinishing ||
      (antrean.tglSerahQc &&
        (antrean.status === 'Proses QC' || antrean.status === 'Proses Finishing'))
  );

  const showGudangJadi = Boolean(
    antrean.tglSerahGudang ||
      antrean.status === 'Selesai' ||
      antrean.status === 'Selesai Gudang' ||
      antrean.status === 'Menunggu Penerimaan Gudang' ||
      antrean.status === 'Menunggu Approval Gudang'
  );

  const visibleCardsCount = [
    showCutting,
    showJahit,
    showQc,
    showFinishing,
    showGudangJadi,
  ].filter(Boolean).length;

  // Stepper horizontal 5 tahap
  const pipelineSteps = [
    {
      key: 'cutting',
      label: 'Cutting',
      done: Boolean(antrean.tglSerahJahit || antrean.status === 'Proses Jahit' || antrean.status === 'Proses QC' || antrean.status === 'Proses Finishing' || showGudangJadi),
      active: Boolean(antrean.status === 'Menunggu Cutting' || antrean.status === 'Proses Cutting' || antrean.status === 'Sedang Diproses'),
    },
    {
      key: 'jahit',
      label: 'Jahit',
      done: Boolean(antrean.tglSerahQc || antrean.status === 'Proses QC' || antrean.status === 'Proses Finishing' || showGudangJadi),
      active: antrean.status === 'Proses Jahit',
    },
    {
      key: 'qc',
      label: 'QC',
      done: Boolean(antrean.tglSerahFinishing || antrean.status === 'Proses Finishing' || showGudangJadi),
      active: antrean.status === 'Proses QC',
    },
    {
      key: 'finishing',
      label: 'Finishing',
      done: showGudangJadi,
      active: antrean.status === 'Proses Finishing',
    },
    {
      key: 'gudang',
      label: 'Gudang Jadi',
      done: Boolean(antrean.tglSerahGudang || antrean.status === 'Selesai' || antrean.status === 'Selesai Gudang'),
      active: antrean.status === 'Menunggu Approval Gudang' || antrean.status === 'Menunggu Penerimaan Gudang',
    },
  ];

  const totalBahanQty = kebutuhanBahanList.reduce(
    (sum, it) => sum + (Number(it.qty) || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#edf1f7] flex flex-col overflow-hidden animate-fade-in font-sans">
      {/* 1. TOP NAVBAR FULL SCREEN */}
      <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-md text-xs font-bold transition-all cursor-pointer border border-white/20 shadow-xs"
            title="Kembali ke Daftar Antrean"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>

          <div className="h-4 w-px bg-white/30 hidden sm:block"></div>

          <div className="flex items-center gap-2 flex-wrap">
            <ReceiptText className="w-4 h-4 text-white" />
            <h3 className="font-extrabold text-sm tracking-tight text-white">
              Detail Lembar Antrean Permintaan Produksi
            </h3>
            <span className="font-mono font-bold text-xs bg-white/20 px-2 py-0.5 rounded border border-white/25 text-white">
              {antrean.noAntrian}
            </span>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Tombol Serahkan Cutting */}
          {antrean.status === 'Menunggu Cutting' && (
            <button
              type="button"
              onClick={() => {
                if (onSerahCutting) onSerahCutting(antrean);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>{antrean.tglSerahCutting ? 'Update Cutting' : 'Serahkan Cutting'}</span>
            </button>
          )}

          {/* Tombol Serahkan Jahit */}
          {(antrean.status === 'Proses Cutting' ||
            antrean.status === 'Sedang Diproses' ||
            (antrean.tglSerahCutting && !antrean.tglSerahJahit)) && (
            <button
              type="button"
              onClick={() => {
                if (onSerahJahit) onSerahJahit(antrean);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <SewingMachineIcon className="w-3.5 h-3.5" />
              <span>{antrean.tglSerahJahit ? 'Update Jahit' : 'Serahkan Jahit'}</span>
            </button>
          )}

          {/* Tombol Serahkan ke QC */}
          {antrean.status === 'Proses Jahit' && (
            <button
              type="button"
              onClick={() => {
                if (onSerahQc) onSerahQc(antrean);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Serahkan ke QC</span>
            </button>
          )}

          {/* Tombol Serahkan ke Tim Gudang Jadi */}
          {antrean.status === 'Proses Finishing' ? (
            <button
              type="button"
              onClick={() => {
                if (onSelesaiFinishing) onSelesaiFinishing(antrean);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
              title="Serahkan Hasil Pengerjaan Finishing ke Tim Gudang Jadi (Step 6 SOP)"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Serahkan ke Gudang Jadi</span>
            </button>
          ) : (
            (antrean.status === 'Proses QC' || antrean.tglSerahFinishing) && (
              <button
                type="button"
                onClick={() => {
                  if (onSerahFinishing) onSerahFinishing(antrean);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>Hasil QC &amp; Finishing</span>
              </button>
            )
          )}

          {antrean.status === 'Menunggu Cutting' ? (
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Antrean</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (onRollbackTahap) onRollbackTahap(antrean);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
              title="Batalkan ke Tahap Sebelumnya (Undo jika salah proses)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Batalkan Tahap (Undo)</span>
            </button>
          )}

          {/* Tombol Bagikan Link Tracking */}
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Bagikan Tautan Tracking Live ke Customer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan Tracking PO</span>
          </button>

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

      {/* 2. BODY CONTAINER MASTER-DETAIL */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="max-w-[1440px] mx-auto w-full p-2 sm:p-2.5 space-y-2">
          {/* STRIP KPI RINGKASAN ATAS (4 KARTU SEJAJAR) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Target Produksi
                </span>
                <span className="font-mono font-black text-lg text-[#0284c7] block leading-tight mt-0.5">
                  {Number(antrean.qty || 0).toLocaleString('id-ID')} Pcs
                </span>
                <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                  Deadline: <strong className="text-slate-700">{antrean.deadline || '-'}</strong>
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-[#0284c7] flex items-center justify-center shrink-0">
                <Shirt className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total Biaya Bahan
                </span>
                <span className="font-mono font-black text-lg text-slate-800 block leading-tight mt-0.5">
                  Rp {hppShowData.totalBahan.toLocaleString('id-ID')}
                </span>
                <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                  {kebutuhanBahanList.length} item terdaftar
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                <Boxes className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Upah Borongan
                </span>
                <span className="font-mono font-black text-lg text-amber-700 block leading-tight mt-0.5">
                  Rp {hppShowData.totalUpah.toLocaleString('id-ID')}
                </span>
                <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                  Cutting + Jahit + Finishing
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-white border border-emerald-200 rounded-lg p-2.5 shadow-2xs flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                  Estimasi HPP / Pcs
                </span>
                <span className="font-mono font-black text-lg text-emerald-700 block leading-tight mt-0.5">
                  Rp {hppShowData.hppPerPcs.toLocaleString('id-ID')}
                </span>
                <span className="text-[10.5px] text-slate-500 font-medium block mt-0.5 truncate">
                  Batch: <strong className="font-mono text-slate-700">Rp {hppShowData.totalHpp.toLocaleString('id-ID')}</strong>
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* GRID UTAMA 2 KOLOM: KIRI IDENTITAS & PRODUK (4 KOL), KANAN PROGRES & BAHAN (8 KOL) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">
            {/* KOLOM KIRI: INFORMASI ANTREAN & SPESIFIKASI PRODUK */}
            <div className="lg:col-span-4 space-y-2">
              {/* KARTU 1: INFORMASI ANTREAN & SPK */}
              <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
                <div className="px-3 py-1.5 bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ReceiptText className="w-4 h-4 text-[#0284c7] shrink-0" />
                    <h4 className="font-bold text-xs text-slate-800 truncate">
                      Informasi Antrean &amp; SPK
                    </h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${getStatusBadgeClass(
                      antrean.status
                    )}`}
                  >
                    {displayStatus}
                  </span>
                </div>

                <div className="px-2.5 py-0 divide-y divide-slate-100">
                  <InfoRow
                    label="No. Antrian"
                    value={
                      <span className="font-mono font-bold text-[#0284c7] bg-[#eff6ff] px-2 py-[1px] rounded border border-[#bfdbfe] inline-block">
                        {antrean.noAntrian}
                      </span>
                    }
                  />
                  <InfoRow
                    label="Status Tahapan"
                    value={
                      <span
                        className={`inline-block px-2 py-[1px] rounded text-[10.5px] font-extrabold border ${getStatusBadgeClass(
                          antrean.status
                        )}`}
                      >
                        {displayStatus}
                      </span>
                    }
                  />
                  <InfoRow
                    label="Prioritas"
                    value={
                      <span
                        className={`inline-flex items-center px-2 py-[1px] rounded text-[10.5px] font-extrabold border ${
                          isUrgent
                            ? 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]'
                            : 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]'
                        }`}
                      >
                        {antrean.prioritas || 'Normal'}
                      </span>
                    }
                  />
                  <InfoRow
                    label="Tanggal Masuk"
                    mono
                    value={
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{antrean.tglMasuk || '-'}</span>
                      </span>
                    }
                  />
                  <InfoRow
                    label="Target Deadline"
                    mono
                    value={antrean.deadline || '-'}
                  />
                  <InfoRow
                    label="Sumber Permintaan"
                    value={antrean.sumberPermintaan || '-'}
                  />
                  <InfoRow
                    label="No. Referensi / PO"
                    value={
                      <span className="font-mono font-semibold text-slate-800 bg-slate-50 px-2 py-[1px] rounded border border-slate-200 inline-block">
                        {antrean.noReff || '-'}
                      </span>
                    }
                  />
                  <InfoRow
                    label="Catatan Khusus"
                    value={antrean.catatan || '-'}
                  />
                </div>
              </div>

              {/* KARTU 2: SPESIFIKASI MODEL PRODUK */}
              <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
                <div className="px-3 py-1.5 bg-[#f8fafc] border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shirt className="w-4 h-4 text-[#0284c7] shrink-0" />
                    <h4 className="font-bold text-xs text-slate-800 truncate">
                      Spesifikasi Model Produk
                    </h4>
                  </div>
                  <span className="font-mono font-bold text-[10.5px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                    {Number(antrean.qty || 0).toLocaleString('id-ID')} Pcs
                  </span>
                </div>

                {productImage && (
                  <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2.5 bg-slate-50/60">
                    <img
                      src={productImage}
                      alt={displayName}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-extrabold text-xs text-slate-900 truncate">
                        {displayName}
                      </div>
                      <div className="font-mono text-[10.5px] font-bold text-[#0284c7] truncate mt-0.5">
                        {antrean.sku}
                      </div>
                    </div>
                  </div>
                )}

                <div className="px-2.5 py-0 divide-y divide-slate-100">
                  <InfoRow
                    label="Kode SKU"
                    value={
                      <span className="font-mono font-bold text-[#0284c7] bg-sky-50 px-2 py-[1px] rounded border border-sky-200 inline-block">
                        {antrean.sku}
                      </span>
                    }
                  />
                  <InfoRow label="Nama Model Produk" value={displayName} />
                  <InfoRow label="Kategori" value={displayCategory} />
                  <InfoRow
                    label="Varian / Ukuran"
                    value={
                      displayUkuran
                        ? `${displayVarian} • ${displayUkuran}`
                        : displayVarian
                    }
                  />
                  <InfoRow
                    label="Bahan Baku Utama"
                    mono
                    value={
                      <span className="text-cyan-800">{displayBahanUtama}</span>
                    }
                  />
                  <InfoRow
                    label="Target Kuantitas"
                    mono
                    value={
                      <span className="text-[#059669] font-extrabold">
                        {Number(antrean.qty || 0).toLocaleString('id-ID')} Pcs
                      </span>
                    }
                  />
                  {hppShowData.hargaJual > 0 && (
                    <>
                      <InfoRow
                        label="Harga Jual"
                        mono
                        value={`Rp ${hppShowData.hargaJual.toLocaleString('id-ID')}`}
                      />
                      <InfoRow
                        label="Estimasi Margin"
                        value={
                          <span
                            className={`px-2 py-[1px] rounded font-mono font-bold text-[10.5px] ${
                              hppShowData.profitPerPcs >= 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {hppShowData.profitPerPcs >= 0 ? '+' : ''}Rp{' '}
                            {hppShowData.profitPerPcs.toLocaleString('id-ID')} (
                            {hppShowData.marginPersen}%)
                          </span>
                        }
                      />
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* KOLOM KANAN: ALUR PROGRES TAHAPAN + BAHAN & RINCIAN BIAYA */}
            <div className="lg:col-span-8 space-y-2">
              {/* KARTU 3: ALUR & PROGRES TAHAPAN PRODUKSI */}
              <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
                <div className="px-3 py-1.5 bg-[#f8fafc] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0284c7]" />
                    <h4 className="font-bold text-xs text-slate-800">
                      Alur &amp; Progres Tahapan Produksi
                    </h4>
                  </div>

                  {/* Stepper Ringkas */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {pipelineSteps.map((step, idx) => (
                      <React.Fragment key={step.key}>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            step.done
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : step.active
                              ? 'bg-sky-50 text-[#0284c7] border-sky-300'
                              : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {step.done ? '✓ ' : ''}
                          {step.label}
                        </span>
                        {idx < pipelineSteps.length - 1 && (
                          <span className="text-slate-300 text-[10px]">›</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {visibleCardsCount > 0 && (
                  <div className="p-2 space-y-2">
                    {/* TAHAP 2: CUTTING */}
                    {showCutting && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <Scissors className="w-3.5 h-3.5 text-[#0284c7]" />
                            Tahap 2: Potong / Cutting
                          </span>
                          {antrean.tglSerahCutting ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0284c7] text-[10px] font-extrabold border border-blue-200">
                              Sudah Diserahkan
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
                              Menunggu Penyerahan
                            </span>
                          )}
                        </div>

                        {antrean.tglSerahCutting ? (
                          <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                            <StageField label="Tgl Serah" value={antrean.tglSerahCutting} mono />
                            <StageField
                              label="Tim Potong"
                              value={antrean.timCutting || 'Tim Cutting'}
                              valueClass="text-[#0284c7]"
                            />
                            <StageField
                              label="Tarif / Pcs"
                              value={`Rp ${(Number(antrean.tarifCutting) || 1500).toLocaleString('id-ID')}`}
                              mono
                            />
                            <StageField
                              label="Total Biaya"
                              value={`Rp ${(Number(antrean.totalBiayaCutting) || ((antrean.qty || 0) * (antrean.tarifCutting || 1500))).toLocaleString('id-ID')}`}
                              mono
                              valueClass="text-[#059669]"
                            />
                            {antrean.catatanCutting && (
                              <div className="sm:col-span-2 pt-1 mt-1 border-t border-slate-100 text-slate-600 text-[11px]">
                                <strong>Catatan:</strong> {antrean.catatanCutting}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-2 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-amber-50/60 text-xs gap-2">
                            <div className="text-amber-800 text-[11px]">
                              Status: <strong>Antrean Baru</strong>. Siap dialokasikan ke Tim Potong.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (onSerahCutting) onSerahCutting(antrean);
                              }}
                              className="px-3 py-1 bg-[#1e40af] hover:bg-[#1d4ed8] text-white font-bold text-[11px] rounded-md flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
                            >
                              <Scissors className="w-3 h-3" />
                              <span>Serahkan ke Cutting</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAHAP 3: JAHIT */}
                    {showJahit && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <SewingMachineIcon className="w-3.5 h-3.5 text-[#4f46e5]" />
                            Tahap 3: Perakitan / Jahit
                          </span>
                          {antrean.tglSerahJahit ? (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-[#4338ca] text-[10px] font-extrabold border border-indigo-200">
                              Sudah Diserahkan
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
                              Menunggu Penyerahan
                            </span>
                          )}
                        </div>

                        {antrean.tglSerahJahit ? (
                          <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                            <StageField label="Tgl Serah" value={antrean.tglSerahJahit} mono />
                            <StageField
                              label="Tim Jahit"
                              value={antrean.timJahit || 'Tim Jahit'}
                              valueClass="text-[#4338ca]"
                            />
                            <StageField
                              label="Tarif / Pcs"
                              value={`Rp ${(Number(antrean.tarifJahit) || 3500).toLocaleString('id-ID')}`}
                              mono
                            />
                            <StageField
                              label="Total Biaya"
                              value={`Rp ${(Number(antrean.totalBiayaJahit) || ((antrean.qty || 0) * (antrean.tarifJahit || 3500))).toLocaleString('id-ID')}`}
                              mono
                              valueClass="text-[#059669]"
                            />
                            {antrean.catatanJahit && (
                              <div className="sm:col-span-2 pt-1 mt-1 border-t border-slate-100 text-slate-600 text-[11px]">
                                <strong>Catatan:</strong> {antrean.catatanJahit}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-2 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50/70 text-xs gap-2">
                            <div className="text-slate-600 text-[11px]">
                              Cutting berjalan/selesai. Siap perakitan Sewing.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (onSerahJahit) onSerahJahit(antrean);
                              }}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-md flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
                            >
                              <SewingMachineIcon className="w-3 h-3" />
                              <span>Serahkan ke Jahit</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAHAP 4: QC */}
                    {showQc && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                            Tahap 4: Quality Control (QC)
                          </span>
                          {antrean.tglSerahQc ? (
                            <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-extrabold border border-teal-200">
                              Dalam Pengecekan
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
                              Menunggu Penyerahan
                            </span>
                          )}
                        </div>

                        {antrean.tglSerahQc ? (
                          <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                            <StageField label="Tgl Masuk QC" value={antrean.tglSerahQc} mono />
                            <StageField
                              label="Tim / Petugas"
                              value={antrean.timQc || 'Tim QC'}
                              valueClass="text-teal-700"
                            />
                            <StageField
                              label="Status Cek"
                              value={antrean.statusQc || 'Pemeriksaan'}
                              valueClass="text-amber-700"
                            />
                            <StageField
                              label="Target QC"
                              value={`${Number(antrean.qty || 0).toLocaleString('id-ID')} Pcs`}
                              mono
                              valueClass="text-[#0284c7]"
                            />
                            <StageField
                              label="Tarif QC"
                              value={`Rp ${(Number(antrean.tarifQc) || 500).toLocaleString('id-ID')}`}
                              mono
                            />
                            <StageField
                              label="Total Upah QC"
                              value={`Rp ${(Number(antrean.totalBiayaQc) || ((antrean.qty || 0) * (antrean.tarifQc || 500))).toLocaleString('id-ID')}`}
                              mono
                              valueClass="text-[#0f766e]"
                            />
                            {antrean.catatanQc && (
                              <div className="sm:col-span-2 pt-1 mt-1 border-t border-slate-100 text-slate-600 text-[11px]">
                                <strong>Catatan:</strong> {antrean.catatanQc}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-2 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50/70 text-xs gap-2">
                            <div className="text-slate-600 text-[11px]">
                              Jahit berjalan/selesai. Siap dialokasikan ke QC.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (onSerahQc) onSerahQc(antrean);
                              }}
                              className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] rounded-md flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>Serahkan ke QC</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAHAP 5: FINISHING & PACKING */}
                    {showFinishing && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Tahap 5: Finishing &amp; Packing
                          </span>
                          {antrean.tglSerahFinishing ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold border border-emerald-200">
                              Dalam Finishing
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
                              Menunggu Penyerahan
                            </span>
                          )}
                        </div>

                        {antrean.tglSerahFinishing ? (
                          <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                            <StageField label="Tgl Masuk" value={antrean.tglSerahFinishing} mono />
                            <StageField
                              label="Tim Finishing"
                              value={antrean.timFinishing || 'Tim Finishing'}
                              valueClass="text-emerald-700"
                            />
                            <StageField
                              label="Lolos QC"
                              value={`✓ ${Number(antrean.qtyPassQc || antrean.qty || 0).toLocaleString('id-ID')} Pcs`}
                              mono
                              valueClass="text-emerald-700"
                            />
                            <StageField
                              label="Reject QC"
                              value={
                                Number(antrean.qtyRejectQc) > 0
                                  ? `${Number(antrean.qtyRejectQc).toLocaleString('id-ID')} Pcs`
                                  : '0 Pcs'
                              }
                              mono
                              valueClass={
                                Number(antrean.qtyRejectQc) > 0
                                  ? 'text-rose-600'
                                  : 'text-slate-500'
                              }
                            />
                            <StageField
                              label="Tarif Finishing"
                              value={`Rp ${(Number(antrean.tarifFinishing) || 1000).toLocaleString('id-ID')}`}
                              mono
                            />
                            <StageField
                              label="Total Upah"
                              value={`Rp ${(Number(antrean.totalBiayaFinishing) || ((Number(antrean.qtyPassQc) || antrean.qty || 0) * (antrean.tarifFinishing || 1000))).toLocaleString('id-ID')}`}
                              mono
                              valueClass="text-[#047857]"
                            />
                            {antrean.catatanRejectQc && (
                              <div className="sm:col-span-2 pt-1 mt-1 border-t border-slate-100 text-rose-700 text-[11px]">
                                <strong>Reject:</strong> {antrean.catatanRejectQc}
                              </div>
                            )}
                            {antrean.catatanFinishing && (
                              <div className="sm:col-span-2 pt-1 mt-1 border-t border-slate-100 text-slate-600 text-[11px]">
                                <strong>Catatan:</strong> {antrean.catatanFinishing}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-2 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50/70 text-xs gap-2">
                            <div className="text-slate-600 text-[11px]">
                              Dalam inspeksi QC. Siap verifikasi jumlah &amp; ke Finishing.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (onSerahFinishing) onSerahFinishing(antrean);
                              }}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-md flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
                            >
                              <PackageCheck className="w-3 h-3" />
                              <span>Cek QC &amp; Serahkan</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAHAP 6: HISTORI PENYERAHAN GUDANG JADI */}
                    {showGudangJadi && (
                      <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg overflow-hidden">
                        <div className="px-2.5 py-1.5 border-b border-emerald-200 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                            <Warehouse className="w-3.5 h-3.5 text-emerald-600" />
                            Tahap 6: Serah Terima Gudang Jadi
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-800 text-[10px] font-extrabold border border-emerald-300">
                            {displayStatus}
                          </span>
                        </div>

                        <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                          <StageField
                            label="Tgl Diserahkan"
                            value={antrean.tglSerahGudang || '-'}
                            mono
                          />
                          <StageField
                            label="Diserahkan Oleh"
                            value={antrean.timFinishing || 'Tim Finishing'}
                            valueClass="text-emerald-700"
                          />
                          <div className="sm:col-span-2 pt-1 mt-1 border-t border-emerald-200/70 flex items-center justify-between text-xs">
                            <span className="text-slate-600 font-medium">Status Gudang</span>
                            <span className="font-bold text-emerald-800">
                              Tersimpan di Mutasi Gudang Jadi
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* KARTU 4: BAHAN BAKU & RINCIAN BIAYA (TABBED) */}
              <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
                <div className="px-3 py-1.5 bg-[#f8fafc] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-4 h-4 text-[#0284c7] shrink-0" />
                    <h4 className="font-bold text-xs text-slate-800 truncate">
                      Bahan Baku &amp; Rincian Biaya
                    </h4>
                  </div>

                  <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setActiveCostTab('bahan')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                        activeCostTab === 'bahan'
                          ? 'bg-white text-[#0284c7] shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Bahan &amp; Aksesoris ({kebutuhanBahanList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCostTab('hpp')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                        activeCostTab === 'hpp'
                          ? 'bg-white text-[#0284c7] shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Rincian HPP &amp; Upah
                    </button>
                  </div>
                </div>

                {activeCostTab === 'bahan' ? (
                  <div className="overflow-x-auto">
                    {kebutuhanBahanList.length === 0 ? (
                      <div className="p-4 text-center text-slate-400 text-xs">
                        Tidak ada rincian bahan/aksesoris khusus yang terdaftar untuk SPK ini.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#f8fafc] text-slate-500 text-[10px] font-extrabold uppercase border-b border-slate-200">
                            <th className="py-1.5 px-2.5 text-center w-10 border-r border-slate-200">
                              NO
                            </th>
                            <th className="py-1.5 px-2.5 border-r border-slate-200">
                              NAMA BAHAN / AKSESORIS
                            </th>
                            <th className="py-1.5 px-2.5 text-center w-20 border-r border-slate-200">
                              QTY
                            </th>
                            <th className="py-1.5 px-2.5 w-24 border-r border-slate-200">SATUAN</th>
                            <th className="py-1.5 px-2.5 text-right w-28 border-r border-slate-200">
                              HARGA SATUAN
                            </th>
                            <th className="py-1.5 px-2.5 text-right w-32 border-r border-slate-200">
                              SUBTOTAL
                            </th>
                            <th className="py-1.5 px-2.5 text-slate-600">CATATAN / SPEK</th>
                          </tr>
                        </thead>
                        <tbody className="font-medium text-slate-700 divide-y divide-slate-100">
                          {kebutuhanBahanList.map((item, idx) => {
                            const q = Number(item.qty || 0);
                            const h = Number(item.hargaSatuan || 0);
                            const sub = q * h;
                            return (
                              <tr key={item.id || idx} className="hover:bg-slate-50 transition-colors">
                                <td className="py-1.5 px-2.5 text-center text-slate-400 font-semibold text-[11px] border-r border-slate-200">
                                  {idx + 1}
                                </td>
                                <td className="py-1.5 px-2.5 font-bold text-slate-900 border-r border-slate-200">
                                  {item.namaBahan || '-'}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-mono font-bold text-xs text-slate-800 border-r border-slate-200">
                                  {q.toLocaleString('id-ID')}
                                </td>
                                <td className="py-1.5 px-2.5 border-r border-slate-200">
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200 text-[11px]">
                                    {item.satuan || 'Pcs'}
                                  </span>
                                </td>
                                <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-slate-700 border-r border-slate-200">
                                  Rp {h.toLocaleString('id-ID')}
                                </td>
                                <td className="py-1.5 px-2.5 text-right font-mono font-bold text-xs text-[#0284c7] border-r border-slate-200 bg-sky-50/30">
                                  Rp {sub.toLocaleString('id-ID')}
                                </td>
                                <td className="py-1.5 px-2.5 text-slate-600 text-[11px]">
                                  {item.catatan || '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 border-t border-slate-200 font-bold text-xs">
                            <td colSpan={2} className="py-1.5 px-2.5 text-right text-slate-600 border-r border-slate-200">
                              Total Alokasi ({kebutuhanBahanList.length} Item)
                            </td>
                            <td className="py-1.5 px-2.5 text-center font-mono text-slate-800 border-r border-slate-200">
                              {totalBahanQty.toLocaleString('id-ID')}
                            </td>
                            <td colSpan={2} className="py-1.5 px-2.5 text-right text-slate-500 border-r border-slate-200">
                              Total Biaya Bahan
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono text-[#0284c7] border-r border-slate-200">
                              Rp {hppShowData.totalBahan.toLocaleString('id-ID')}
                            </td>
                            <td className="py-1.5 px-2.5"></td>
                          </tr>
                        </tfoot>
                      </table>
                    )}
                  </div>
                ) : (
                  <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
                    <StageField
                      label="Biaya Bahan Baku"
                      value={`Rp ${hppShowData.totalBahan.toLocaleString('id-ID')}`}
                      mono
                      valueClass="text-[#0284c7]"
                    />
                    <StageField
                      label="Upah Cutting"
                      value={`Rp ${hppShowData.biayaCut.toLocaleString('id-ID')}`}
                      mono
                    />
                    <StageField
                      label="Upah Jahit"
                      value={`Rp ${hppShowData.biayaJht.toLocaleString('id-ID')}`}
                      mono
                    />
                    <StageField
                      label="Upah Finishing"
                      value={`Rp ${hppShowData.biayaFin.toLocaleString('id-ID')}`}
                      mono
                    />
                    <StageField
                      label="Total Upah Borongan"
                      value={`Rp ${hppShowData.totalUpah.toLocaleString('id-ID')}`}
                      mono
                      valueClass="text-amber-700"
                    />
                    <StageField
                      label={`Total HPP Batch (${antrean.qty} Pcs)`}
                      value={`Rp ${hppShowData.totalHpp.toLocaleString('id-ID')}`}
                      mono
                      valueClass="text-slate-900"
                    />
                    <StageField
                      label="HPP / Pcs"
                      value={`Rp ${hppShowData.hppPerPcs.toLocaleString('id-ID')}`}
                      mono
                      valueClass="text-emerald-700"
                    />
                    {hppShowData.hargaJual > 0 && (
                      <>
                        <StageField
                          label="Harga Jual"
                          value={`Rp ${hppShowData.hargaJual.toLocaleString('id-ID')}`}
                          mono
                        />
                        <StageField
                          label="Margin / Pcs"
                          value={`${hppShowData.profitPerPcs >= 0 ? '+' : ''}Rp ${hppShowData.profitPerPcs.toLocaleString('id-ID')} (${hppShowData.marginPersen}%)`}
                          mono
                          valueClass={
                            hppShowData.profitPerPcs >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM BAR */}
      <div className="bg-white border-t border-[#cbd5e1] px-3 py-1.5 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0">
        <div className="flex items-center gap-3 text-xs">
          <div className="text-slate-500 font-medium">
            No Antrean: <span className="font-mono font-bold text-slate-800">{antrean.noAntrian}</span>
          </div>
          <span className="text-slate-300 hidden sm:inline">•</span>
          <div className="font-semibold text-slate-700">
            Total Target: <strong className="text-[#059669]">{Number(antrean.qty || 0).toLocaleString('id-ID')} Pcs</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-md shadow-xs transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Antrean</span>
        </button>
      </div>

      {/* Modal Share Tracking */}
      <ShareTrackingModal
        isOpen={isShareOpen}
        item={antrean}
        onClose={() => setIsShareOpen(false)}
      />
    </div>
  );
}
