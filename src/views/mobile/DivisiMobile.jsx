import React, { useMemo, useState, useEffect } from 'react';
import {
  Scissors,
  ShieldCheck,
  PackageCheck,
  Camera,
  RefreshCw,
  Search,
  Printer,
  Flame,
  Calendar,
  CheckCircle2,
  ArrowRight,
  LogOut,
  Monitor,
  Clock,
} from 'lucide-react';
import DetailPermintaanModalMobile from './DetailPermintaanModalMobile';
import CetakSpkModal from '../desktop/antrean/CetakSpkModal';
import SewingMachineIcon from '../desktop/antrean/SewingMachineIcon';

const DIVISION_CONFIG = {
  cutting: {
    title: 'Divisi Cutting',
    subtitle: 'Potong Bahan & Pola',
    gradient: 'from-blue-700 via-indigo-700 to-indigo-800',
    accentBg: 'bg-blue-600',
    accentText: 'text-blue-700',
    accentSoft: 'bg-blue-50 border-blue-200 text-blue-800',
    Icon: Scissors,
    tabs: [
      { key: 'masuk', label: 'Menunggu' },
      { key: 'proses', label: 'Diproses' },
      { key: 'riwayat', label: 'Riwayat' },
    ],
  },
  jahit: {
    title: 'Divisi Jahit',
    subtitle: 'Perakitan & Penjahitan',
    gradient: 'from-purple-700 via-fuchsia-700 to-purple-800',
    accentBg: 'bg-purple-600',
    accentText: 'text-purple-700',
    accentSoft: 'bg-purple-50 border-purple-200 text-purple-800',
    Icon: SewingMachineIcon,
    tabs: [
      { key: 'masuk', label: 'Siap Jahit' },
      { key: 'proses', label: 'Sedang Jahit' },
      { key: 'riwayat', label: 'Riwayat' },
    ],
  },
  qc: {
    title: 'Divisi QC',
    subtitle: 'Inspeksi Mutu & Sortir',
    gradient: 'from-cyan-700 via-teal-700 to-teal-800',
    accentBg: 'bg-teal-600',
    accentText: 'text-teal-700',
    accentSoft: 'bg-teal-50 border-teal-200 text-teal-800',
    Icon: ShieldCheck,
    tabs: [
      { key: 'proses', label: 'Antrean QC' },
      { key: 'riwayat', label: 'Riwayat' },
    ],
  },
  finishing: {
    title: 'Divisi Finishing',
    subtitle: 'Setrika, Packing & Gudang',
    gradient: 'from-emerald-700 via-teal-700 to-emerald-800',
    accentBg: 'bg-emerald-600',
    accentText: 'text-emerald-700',
    accentSoft: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    Icon: PackageCheck,
    tabs: [
      { key: 'proses', label: 'Finishing' },
      { key: 'riwayat', label: 'Riwayat' },
    ],
  },
};

export default function DivisiMobile({
  division = 'cutting', // 'cutting' | 'jahit' | 'qc' | 'finishing'
  antreanList = [],
  products = [],
  currentUser = null,
  onNextStatus,
  onOpenScanner,
  onRefresh,
  onSwitchToDesktop,
  onLogout,
}) {
  const cfg = DIVISION_CONFIG[division] || DIVISION_CONFIG.cutting;
  const Icon = cfg.Icon;

  const [activeTab, setActiveTab] = useState(cfg.tabs[0].key);
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [qrItem, setQrItem] = useState(null);

  useEffect(() => {
    setActiveTab(cfg.tabs[0].key);
  }, [division]);

  const getProductBySku = (sku) =>
    products.find((p) => (p.sku || '').toLowerCase() === (sku || '').toLowerCase()) || null;

  const handleRefreshClick = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  // Kelompokkan antrean berdasarkan divisi & tab
  const tabData = useMemo(() => {
    const map = {};
    if (division === 'cutting') {
      map.masuk = antreanList.filter((a) => a.status === 'Menunggu Cutting');
      map.proses = antreanList.filter(
        (a) => a.status === 'Proses Cutting' || a.status === 'Sedang Diproses'
      );
      map.riwayat = antreanList.filter((a) =>
        ['Proses Jahit', 'Proses QC', 'Proses Finishing', 'Menunggu Approval Gudang', 'Selesai', 'Selesai Gudang'].includes(a.status)
      );
    } else if (division === 'jahit') {
      map.masuk = antreanList.filter(
        (a) => a.status === 'Proses Cutting' || a.status === 'Sedang Diproses'
      );
      map.proses = antreanList.filter((a) => a.status === 'Proses Jahit');
      map.riwayat = antreanList.filter((a) =>
        ['Proses QC', 'Proses Finishing', 'Menunggu Approval Gudang', 'Selesai', 'Selesai Gudang'].includes(a.status)
      );
    } else if (division === 'qc') {
      map.proses = antreanList.filter((a) => a.status === 'Proses QC');
      map.riwayat = antreanList.filter((a) =>
        ['Proses Finishing', 'Menunggu Approval Gudang', 'Selesai', 'Selesai Gudang'].includes(a.status)
      );
    } else {
      map.proses = antreanList.filter((a) => a.status === 'Proses Finishing');
      map.riwayat = antreanList.filter((a) =>
        ['Menunggu Approval Gudang', 'Selesai', 'Selesai Gudang'].includes(a.status)
      );
    }
    return map;
  }, [antreanList, division]);

  const currentList = useMemo(() => {
    const base = tabData[activeTab] || [];
    if (!searchTerm.trim()) return base;
    const q = searchTerm.toLowerCase();
    return base.filter(
      (a) =>
        (a.noAntrian || '').toLowerCase().includes(q) ||
        (a.namaProduk || '').toLowerCase().includes(q) ||
        (a.sku || '').toLowerCase().includes(q) ||
        (a.noReff || '').toLowerCase().includes(q)
    );
  }, [tabData, activeTab, searchTerm]);

  const getActionLabel = (item) => {
    if (division === 'cutting') {
      if (item.status === 'Menunggu Cutting') return 'Mulai Cutting';
      if (item.status === 'Proses Cutting' || item.status === 'Sedang Diproses')
        return 'Selesai → Serah Jahit';
    }
    if (division === 'jahit') {
      if (item.status === 'Proses Cutting' || item.status === 'Sedang Diproses')
        return 'Ambil & Mulai Jahit';
      if (item.status === 'Proses Jahit') return 'Selesai → Serah QC';
    }
    if (division === 'qc' && item.status === 'Proses QC') {
      return 'Inspeksi QC → Finishing';
    }
    if (division === 'finishing' && item.status === 'Proses Finishing') {
      return 'Selesai → Gudang Jadi';
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col select-none">
      {/* HEADER DIVISI MOBILE */}
      <div className={`bg-gradient-to-br ${cfg.gradient} text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black tracking-tight leading-tight truncate">
                {cfg.title}
              </h1>
              <p className="text-[11px] text-white/85 truncate">
                {currentUser?.nama || cfg.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefreshClick}
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            {onSwitchToDesktop && (
              <button
                type="button"
                onClick={onSwitchToDesktop}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                title="Mode Desktop"
              >
                <Monitor className="w-4 h-4" />
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-8 h-8 rounded-xl bg-rose-500/80 hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* TOMBOL UTAMA SCAN QR KAMERA */}
        {division === 'cutting' ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenScanner && onOpenScanner('mulai_cutting')}
              className="py-2.5 px-3 rounded-2xl bg-white text-slate-900 shadow-lg active:scale-98 transition-transform cursor-pointer flex items-center gap-2 text-left"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                <Scissors className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11.5px] font-extrabold leading-tight truncate flex items-center gap-1">
                  <Camera className="w-3 h-3 text-blue-600 shrink-0" />
                  <span>Mulai Cutting</span>
                </div>
                <div className="text-[10px] text-slate-500 font-semibold truncate">
                  Terima SPK Baru
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenScanner && onOpenScanner('serah_jahit')}
              className="py-2.5 px-3 rounded-2xl bg-purple-50 border border-purple-200 text-purple-950 shadow-lg active:scale-98 transition-transform cursor-pointer flex items-center gap-2 text-left"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <SewingMachineIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11.5px] font-extrabold leading-tight truncate flex items-center gap-1">
                  <Camera className="w-3 h-3 text-purple-700 shrink-0" />
                  <span>Serah Jahit</span>
                </div>
                <div className="text-[10px] text-purple-700 font-semibold truncate">
                  Ke Tukang Jahit
                </div>
              </div>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenScanner && onOpenScanner(null)}
            className="w-full py-2.5 px-4 rounded-2xl bg-white text-slate-900 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-transform cursor-pointer"
          >
            <Camera className={`w-4 h-4 ${cfg.accentText}`} />
            <span>Scan QR Label Produk (Kamera HP)</span>
          </button>
        )}
      </div>

      {/* FILTER TABS & SEARCH */}
      <div className="px-3.5 pt-3 space-y-2.5">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs">
          {cfg.tabs.map((tab) => {
            const count = (tabData[tab.key] || []).length;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive ? `${cfg.accentBg} text-white shadow-xs` : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari No. SPK, produk, SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 text-slate-800 shadow-2xs"
          />
        </div>
      </div>

      {/* LIST KARTU SPK */}
      <div className="flex-1 px-3.5 py-3 space-y-2.5 pb-10">
        {currentList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 space-y-1">
            <CheckCircle2 className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-bold text-slate-600">Tidak ada antrean di tab ini</p>
            <p className="text-[11px]">Gunakan tombol Scan QR di atas untuk memproses SPK.</p>
          </div>
        ) : (
          currentList.map((item) => {
            const actionLabel = getActionLabel(item);
            const isUrgent = item.prioritas === 'Urgent';
            const matchedProd = getProductBySku(item.sku);
            const cardImg = item.gambarProduk || matchedProd?.gambar || '';

            return (
              <div
                key={item.id}
                onClick={() => setDetailItem(item)}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5 cursor-pointer active:scale-[0.99] transition-transform"
              >
                {/* Top Row: Thumbnail (jika ada) + No SPK + Qty */}
                <div className="flex items-start justify-between gap-2.5">
                  {cardImg && (
                    <img
                      src={cardImg}
                      alt={item.namaProduk || item.sku}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-50"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-xs text-slate-900">
                        {item.noAntrian}
                      </span>
                      {isUrgent && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 text-[9.5px] font-black">
                          <Flame className="w-2.5 h-2.5" /> URGENT
                        </span>
                      )}
                      {division === 'jahit' && item.timJahit && (
                        <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 text-[9.5px] font-bold">
                          Penjahit: {item.timJahit}
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 leading-snug mt-0.5">
                      {item.namaProduk || '-'}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500">
                      {item.sku} • {item.varian || '-'} ({item.ukuran || '-'})
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className={`font-mono font-black text-base ${cfg.accentText} leading-none block`}>
                      {Number(item.qty || 0).toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">Pcs</span>
                  </div>
                </div>

                {/* Info Tanggal & Status */}
                <div className="flex items-center justify-between text-[10.5px] text-slate-500 pt-1.5 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {item.tglMasuk || '-'}
                    </span>
                    {item.deadline && (
                      <span className="inline-flex items-center gap-1 font-mono text-rose-600 font-semibold">
                        <Clock className="w-3 h-3" />
                        {item.deadline}
                      </span>
                    )}
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.accentSoft}`}>
                    {item.status}
                  </span>
                </div>

                {/* Tombol Aksi */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQrItem(item);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    title="Lihat / Cetak Label QR"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>QR</span>
                  </button>

                  {actionLabel && onNextStatus && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNextStatus(item);
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl ${cfg.accentBg} text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-98 cursor-pointer`}
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Detail Permintaan + Gambar Produk */}
      <DetailPermintaanModalMobile
        isOpen={Boolean(detailItem)}
        item={detailItem}
        product={detailItem ? getProductBySku(detailItem.sku) : null}
        onClose={() => setDetailItem(null)}
        onOpenQr={(it) => {
          setDetailItem(null);
          setQrItem(it);
        }}
        nextActionLabel={detailItem ? getActionLabel(detailItem) || '' : ''}
        onNextStatus={(it) => {
          setDetailItem(null);
          if (onNextStatus) onNextStatus(it);
        }}
      />

      {/* Modal QR Code Label */}
      <CetakSpkModal
        isOpen={Boolean(qrItem)}
        antrean={qrItem}
        antreanList={antreanList}
        products={products}
        onClose={() => setQrItem(null)}
        forceModal={true}
      />
    </div>
  );
}
