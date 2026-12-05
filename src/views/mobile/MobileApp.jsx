import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Scissors,
  ArrowLeftRight,
  Package,
  Users,
  Boxes,
  Tag,
  Warehouse,
  Plus,
} from 'lucide-react';

// Komponen modular terpisah untuk setiap menu & fitur Mobile
import MobileHeader from './MobileHeader';
import MobileSubHeader from './MobileSubHeader';
import MobileNavigation from './MobileNavigation';
import DashboardMobile from './DashboardMobile';
import AntreanMobile from './AntreanMobile';
import MutasiMobile from './MutasiMobile';
import ProdukMobile from './ProdukMobile';
import KaryawanMobile from './KaryawanMobile';
import BahanMobile from './BahanMobile';
import KategoriMobile from './KategoriMobile';
import LaporanMobile from './LaporanMobile';
import PembayaranUpahMobile from './PembayaranUpahMobile';
import KasbonMobile from './KasbonMobile';
import MobileMenuSheet from './MobileMenuSheet';
import AddAntreanModalMobile from './AddAntreanModalMobile';
import LanjutTahapModalMobile from './LanjutTahapModalMobile';
import MobileNotificationModal from './MobileNotificationModal';
import DivisiMobile from './DivisiMobile';
import TimDivisiMobile from './TimDivisiMobile';
import ScannerModal from '../../components/common/ScannerModal';

// Helper deteksi dan resolusi route aktif dari hash URL browser
function resolveMobileRouteFromHash(isGudang = false, userRole = 'superadmin') {
  try {
    const hash = (typeof window !== 'undefined' ? window.location.hash : '')
      .replace('#', '')
      .trim();

    // Khusus Admin Gudang: HANYA ada 2 rute (SPK 'antrean' dan 'mutasi')
    if (isGudang) {
      if (hash === 'mutasi' || hash === 'mutasi-gudang-jadi') return { tab: 'mutasi', sub: null };
      return { tab: 'antrean', sub: null };
    }

    if (hash === 'antrean' || hash === 'divisi-cutting') return { tab: 'antrean', sub: null };
    if (hash === 'mutasi' || hash === 'mutasi-bahan' || hash === 'mutasi-gudang-jadi')
      return { tab: 'mutasi', sub: null };
    if (hash === 'products' || hash === 'produk') return { tab: 'produk', sub: null };
    if (hash === 'employees' || hash === 'karyawan') return { tab: 'menu', sub: 'karyawan' };
    if (hash === 'tim-cutting') return { tab: 'menu', sub: 'tim-cutting' };
    if (hash === 'tim-qc') return { tab: 'menu', sub: 'tim-qc' };
    if (hash === 'tim-finishing') return { tab: 'menu', sub: 'tim-finishing' };
    if (hash === 'bahan') return { tab: 'menu', sub: 'bahan' };
    if (hash === 'categories' || hash === 'kategori') return { tab: 'menu', sub: 'kategori' };
    if (hash === 'laporan' || hash === 'laporan-stok-gudang')
      return { tab: 'menu', sub: 'laporan' };
    if (hash === 'pembayaran-upah' || hash === 'upah')
      return { tab: 'menu', sub: 'pembayaran-upah' };
    if (hash === 'kasbon')
      return { tab: 'menu', sub: 'kasbon' };
    if (hash === 'dashboard' || hash === 'home') return { tab: 'home', sub: null };

    // Cek localStorage jika hash kosong
    const saved = localStorage.getItem('konveksi_mobile_tab');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.tab) {
        if (isGudang) {
          if (parsed.tab === 'mutasi') return { tab: 'mutasi', sub: null };
          return { tab: 'antrean', sub: null };
        }
        return parsed;
      }
    }
  } catch (_) {}
  return isGudang
    ? { tab: 'antrean', sub: null }
    : userRole === 'cutting'
    ? { tab: 'antrean', sub: null }
    : { tab: 'home', sub: null };
}

export default function MobileApp({
  products,
  setProducts,
  categories,
  setCategories,
  employees,
  setEmployees,
  bahan,
  setBahan,
  antreanList,
  setAntreanList,
  mutasiList,
  setMutasiList,
  mutasiGudangJadiList,
  setMutasiGudangJadiList,
  dbConnected,
  onSwitchToDesktop,
  userRole = 'superadmin',
  currentUser = null,
  onLogout = () => {},
}) {
  const isGudang = userRole === 'gudang';
  const isDivisiOperasional = ['cutting', 'jahit', 'qc', 'finishing'].includes(userRole);
  // Tab Navigasi Aktif Mobile: 'home' | 'antrean' | 'mutasi' | 'produk' | 'menu'
  // Diinisialisasi langsung dari URL hash agar saat di-reload tetap di menu tersebut!
  const [mobileRoute, setMobileRoute] = useState(() => resolveMobileRouteFromHash(isGudang, userRole));
  const mobileTab = isGudang
    ? (mobileRoute.tab === 'mutasi' ? 'mutasi' : 'antrean')
    : mobileRoute.tab;
  const activeSubView = isGudang ? null : mobileRoute.sub;

  // Fungsi navigasi mobile yang memperbarui URL hash & localStorage
  const navigateMobile = (tab, sub = null) => {
    if (isGudang) {
      tab = tab === 'mutasi' ? 'mutasi' : 'antrean';
      sub = null;
    }

    setMobileRoute({ tab, sub });

    // Petakan ke hash URL browser agar saat reload tetap berada di menu ini
    let targetHash = isGudang ? (tab === 'mutasi' ? 'mutasi' : 'antrean') : 'dashboard';
    if (!isGudang) {
      if (sub) {
        if (sub === 'karyawan') targetHash = 'employees';
        else if (sub === 'tim-cutting') targetHash = 'tim-cutting';
        else if (sub === 'tim-qc') targetHash = 'tim-qc';
        else if (sub === 'tim-finishing') targetHash = 'tim-finishing';
        else if (sub === 'bahan') targetHash = 'bahan';
        else if (sub === 'kategori') targetHash = 'categories';
        else if (sub === 'laporan') targetHash = 'laporan-stok-gudang';
        else if (sub === 'pembayaran-upah') targetHash = 'pembayaran-upah';
        else if (sub === 'kasbon') targetHash = 'kasbon';
      } else {
        if (tab === 'antrean') targetHash = userRole === 'cutting' ? 'divisi-cutting' : 'antrean';
        else if (tab === 'mutasi') targetHash = 'mutasi';
        else if (tab === 'produk') targetHash = 'products';
        else if (tab === 'home') targetHash = 'dashboard';
      }
    }

    try {
      localStorage.setItem('konveksi_mobile_tab', JSON.stringify({ tab, sub }));
      localStorage.setItem('konveksi_active_menu', targetHash);
      if (window.location.hash !== `#${targetHash}`) {
        window.history.replaceState(null, '', `#${targetHash}`);
      }
    } catch (_) {}
  };

  // Sinkronisasi event URL Hash (tombol browser Back / Forward / Reload)
  useEffect(() => {
    const handleHash = () => {
      const route = resolveMobileRouteFromHash(isGudang, userRole);
      setMobileRoute(route);
    };

    window.addEventListener('hashchange', handleHash);

    // Pastikan hash URL browser tersinkronisasi saat pertama kali dimuat
    try {
      let targetHash = isGudang
        ? (mobileTab === 'mutasi' ? 'mutasi' : 'antrean')
        : 'dashboard';
      if (!isGudang) {
        if (activeSubView) {
          if (activeSubView === 'karyawan') targetHash = 'employees';
          else if (activeSubView === 'bahan') targetHash = 'bahan';
          else if (activeSubView === 'kategori') targetHash = 'categories';
          else if (activeSubView === 'laporan') targetHash = 'laporan-stok-gudang';
          else if (activeSubView === 'pembayaran-upah') targetHash = 'pembayaran-upah';
          else if (activeSubView === 'kasbon') targetHash = 'kasbon';
        } else if (mobileTab === 'antrean') targetHash = userRole === 'cutting' ? 'divisi-cutting' : 'antrean';
        else if (mobileTab === 'mutasi') targetHash = 'mutasi';
        else if (mobileTab === 'produk') targetHash = 'products';
      }

      if (!window.location.hash || isGudang) {
        window.history.replaceState(null, '', `#${targetHash}`);
      }
    } catch (_) {}

    return () => window.removeEventListener('hashchange', handleHash);
  }, [isGudang, userRole, mobileTab, activeSubView]);

  // State Modal Drawer, Tambah Antrean & Pusat Notifikasi
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAddAntreanOpen, setIsAddAntreanOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Hitung jumlah order aktif & urgent
  const activeOrderCount = useMemo(() => {
    return antreanList.filter(
      (a) => (a.status || a.statusTahapan) !== 'Selesai Gudang' && (a.status || a.statusTahapan) !== 'Selesai'
    ).length;
  }, [antreanList]);

  const activeUrgentCount = useMemo(() => {
    return antreanList.filter(
      (a) =>
        ((a.prioritas || '').toLowerCase() === 'urgent' ||
          (a.prioritas || '').toLowerCase() === 'tinggi') &&
        (a.status || a.statusTahapan) !== 'Selesai Gudang' &&
        (a.status || a.statusTahapan) !== 'Selesai'
    ).length;
  }, [antreanList]);

  // Perhitungan Notifikasi Peringatan Operasional Menyeluruh
  const notificationCount = useMemo(() => {
    let count = 0;
    // 1. Order urgent atau siap potong
    count += antreanList.filter(
      (a) =>
        (a.status || a.statusTahapan) !== 'Selesai Gudang' &&
        (a.status || a.statusTahapan) !== 'Selesai' &&
        (((a.prioritas || '').toLowerCase() === 'urgent' ||
          (a.prioritas || '').toLowerCase() === 'tinggi') ||
          (a.status || a.statusTahapan) === 'Menunggu Cutting' ||
          (a.status || a.statusTahapan) === 'Draft')
    ).length;

    // 2. Bahan baku menipis
    count += bahan.filter(
      (b) => Number(b.stokSaatIni ?? b.stok ?? 0) <= Number(b.stokMinimum ?? 20)
    ).length;

    // 3. Produk habis
    count += products.filter(
      (p) => Number(p.stok || 0) === 0 || p.status === 'Habis'
    ).length;

    return count;
  }, [antreanList, bahan, products]);

  // State Modal Lanjut Tahap Produksi SOP Mobile
  const [selectedNextStatusItem, setSelectedNextStatusItem] = useState(null);
  const [isGlobalScannerOpen, setIsGlobalScannerOpen] = useState(false);
  const [scannerActionMode, setScannerActionMode] = useState(null);

  const handleOpenMobileScanner = (mode = null) => {
    setScannerActionMode(mode || null);
    setIsGlobalScannerOpen(true);
  };

  const handleCloseMobileScanner = () => {
    setIsGlobalScannerOpen(false);
    setScannerActionMode(null);
  };

  const jahitWorkers = useMemo(() => {
    return (employees || []).filter(
      (e) =>
        e.status === 'Aktif' &&
        (String(e.bagian || '').toLowerCase().includes('jahit') ||
          String(e.bagian || '').toLowerCase().includes('sew') ||
          String(e.kategori || '').toLowerCase().includes('borongan'))
    );
  }, [employees]);

  // Handler Buka Modal Serah Tahapan Produksi (Cutting, Jahit, QC, Finishing, Gudang)
  const handleOpenNextStatus = (item) => {
    setSelectedNextStatusItem(item);
  };

  // Handler Refresh Data Antrean setelah Serah Tahapan
  const handleRefreshAntrean = async () => {
    try {
      const data = await api.getAntrean();
      if (Array.isArray(data)) {
        setAntreanList(data);
      }
    } catch (err) {
      console.warn('Gagal refresh antrean:', err);
    }
  };

  // Handler setelah Antrean baru dibuat (mendukung 1 produk maupun multi-produk sekaligus)
  const handleAntreanCreated = (newItemOrArray) => {
    const items = Array.isArray(newItemOrArray) ? newItemOrArray : [newItemOrArray];
    setAntreanList((prev) => [...items, ...prev]);
    handleRefreshAntrean();
    navigateMobile('antrean', null);
  };

  // Auto-simpan / update status ke DB langsung saat scan selesai di Mobile (tanpa form!)
  const handleAutoScanMobile = async (item, actionType, user, extra = {}) => {
    const today = new Date().toISOString().slice(0, 10);
    const workerName = user?.nama || currentUser?.nama || 'Operator Mobile';
    const currentStatus =
      item.status === 'Sedang Diproses' ? 'Proses Cutting' : item.status;
    const qty = Math.max(1, Number(item.qty) || 1);
    const effectiveAction = actionType || scannerActionMode;

    if (
      currentStatus === 'Menunggu Approval Gudang' ||
      currentStatus === 'Selesai' ||
      currentStatus === 'Selesai Gudang'
    ) {
      throw new Error(`SPK ${item.noAntrian} sudah berstatus "${currentStatus}" dan tidak bisa di-scan lagi.`);
    }

    if (effectiveAction === 'mulai_cutting') {
      if (currentStatus !== 'Menunggu Cutting' && currentStatus !== 'Draft') {
        throw new Error(
          currentStatus === 'Proses Cutting'
            ? `SPK ${item.noAntrian} sudah masuk Proses Cutting. Gunakan tombol "Serah Jahit" untuk menyerahkan ke Tukang Jahit.`
            : `SPK ${item.noAntrian} sudah di tahap "${currentStatus}".`
        );
      }
      await api.serahCutting({
        ids: [item.id],
        tglSerahCutting: today,
        timCutting: userRole === 'cutting' ? workerName : (item.timCutting || workerName),
        tarifCutting: Number(item.tarifCutting) || 1500,
        catatanCutting: 'Auto-scan Terima/Mulai Cutting Mobile',
      });
      await handleRefreshAntrean();
      return {
        message: `Tersimpan! ${item.noAntrian} (${item.namaProduk || item.sku}) → Proses Cutting`,
        nextStatus: 'Proses Cutting',
      };
    }

    if (effectiveAction === 'serah_jahit') {
      if (currentStatus !== 'Proses Cutting') {
        throw new Error(
          currentStatus === 'Menunggu Cutting' || currentStatus === 'Draft'
            ? `SPK ${item.noAntrian} belum mulai Cutting. Scan di "Mulai Cutting" terlebih dahulu.`
            : `SPK ${item.noAntrian} sudah berstatus "${currentStatus}".`
        );
      }
      const chosenPenjahit =
        (extra?.targetWorker || '').trim() ||
        (userRole === 'jahit' ? workerName : '') ||
        item.timJahit ||
        'Tim Jahit';
      await api.serahJahit({
        ids: [item.id],
        tglSerahJahit: today,
        timJahit: chosenPenjahit,
        tarifJahit: Number(item.tarifJahit) || 3500,
        catatanJahit: 'Auto-scan Serah ke Tukang Jahit Mobile',
      });
      await handleRefreshAntrean();
      return {
        message: `Tersimpan! ${item.noAntrian} (${item.namaProduk || item.sku}) → Diserahkan ke ${chosenPenjahit}`,
        nextStatus: 'Proses Jahit',
      };
    }

    if (userRole === 'cutting' && !['Menunggu Cutting', 'Draft', 'Proses Cutting'].includes(currentStatus)) {
      throw new Error(`SPK ${item.noAntrian} sudah di tahap "${currentStatus}" (bukan tahap Cutting).`);
    }
    if (userRole === 'jahit' && !['Proses Cutting', 'Proses Jahit'].includes(currentStatus)) {
      throw new Error(`SPK ${item.noAntrian} berstatus "${currentStatus}" (bukan tahap Jahit).`);
    }
    if (userRole === 'qc' && currentStatus !== 'Proses QC') {
      throw new Error(`SPK ${item.noAntrian} berstatus "${currentStatus}" (bukan tahap QC).`);
    }
    if (userRole === 'finishing' && currentStatus !== 'Proses Finishing') {
      throw new Error(`SPK ${item.noAntrian} berstatus "${currentStatus}" (bukan tahap Finishing).`);
    }

    let nextStatusLabel = '';

    if (currentStatus === 'Menunggu Cutting' || currentStatus === 'Draft') {
      await api.serahCutting({
        ids: [item.id],
        tglSerahCutting: today,
        timCutting: userRole === 'cutting' ? workerName : (item.timCutting || workerName),
        tarifCutting: Number(item.tarifCutting) || 1500,
        catatanCutting: 'Auto-scan QR Mobile',
      });
      nextStatusLabel = 'Proses Cutting';
    } else if (currentStatus === 'Proses Cutting') {
      await api.serahJahit({
        ids: [item.id],
        tglSerahJahit: today,
        timJahit: userRole === 'jahit' ? workerName : (item.timJahit || 'Tim Jahit'),
        tarifJahit: Number(item.tarifJahit) || 3500,
        catatanJahit: 'Auto-scan QR Mobile',
      });
      nextStatusLabel = 'Proses Jahit';
    } else if (currentStatus === 'Proses Jahit') {
      await api.serahQc({
        ids: [item.id],
        tglSerahQc: today,
        timQc: userRole === 'qc' ? workerName : (item.timQc || 'Tim QC'),
        tarifQc: Number(item.tarifQc) || 500,
        catatanQc: 'Auto-scan QR Mobile',
      });
      nextStatusLabel = 'Proses QC';
    } else if (currentStatus === 'Proses QC') {
      await api.serahFinishing({
        ids: [item.id],
        qtyPassQc: qty,
        qtyRejectQc: 0,
        catatanRejectQc: '',
        tglSerahFinishing: today,
        timFinishing: userRole === 'finishing' ? workerName : (item.timFinishing || 'Tim Finishing'),
        tarifFinishing: Number(item.tarifFinishing) || 1000,
        catatanFinishing: 'Auto-scan QR Mobile',
      });
      nextStatusLabel = 'Proses Finishing';
    } else if (currentStatus === 'Proses Finishing') {
      await api.selesaiFinishing({
        id: item.id,
        noAntrian: item.noAntrian || `ANT-${item.id}`,
        sku: item.sku,
        qty: Number(item.qtyPassQc || qty),
        lokasiRak: 'RAK-GUDANG-A1',
        petugas: workerName,
        catatan: 'Auto-scan QR Mobile',
      });
      nextStatusLabel = 'Menunggu Approval Gudang';
    } else {
      throw new Error(`SPK ${item.noAntrian} sudah berstatus "${currentStatus}".`);
    }

    await handleRefreshAntrean();
    return {
      message: `Tersimpan! ${item.noAntrian} (${item.namaProduk || item.sku}) → ${nextStatusLabel}`,
      nextStatus: nextStatusLabel,
    };
  };

  // KHUSUS ROLE CUTTING, JAHIT, QC, FINISHING DI MOBILE: TAMPILAN KERJA DIVISI + SCANNER KAMERA
  if (isDivisiOperasional) {
    return (
      <div className="min-h-screen w-full bg-slate-100 font-sans text-slate-800">
        <DivisiMobile
          division={userRole}
          antreanList={antreanList}
          products={products}
          currentUser={currentUser}
          onNextStatus={handleOpenNextStatus}
          onOpenScanner={handleOpenMobileScanner}
          onRefresh={handleRefreshAntrean}
          onSwitchToDesktop={onSwitchToDesktop}
          onLogout={onLogout}
        />

        {selectedNextStatusItem && (
          <LanjutTahapModalMobile
            isOpen={Boolean(selectedNextStatusItem)}
            item={selectedNextStatusItem}
            employees={employees}
            products={products}
            currentUser={currentUser}
            onClose={() => setSelectedNextStatusItem(null)}
            onSuccess={handleRefreshAntrean}
          />
        )}

        <ScannerModal
          isOpen={isGlobalScannerOpen}
          onClose={handleCloseMobileScanner}
          division={userRole}
          antreanList={antreanList}
          currentUser={currentUser}
          autoSubmit={true}
          scanActionMode={scannerActionMode}
          targetWorkerOptions={scannerActionMode === 'serah_jahit' ? jahitWorkers : []}
          targetWorkerLabel="Tukang Jahit Penerima"
          onActionSuccess={handleAutoScanMobile}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-[#f1f5f9] text-slate-800 overflow-hidden font-sans select-none">
      {/* 1. HEADER KHUSUS ADMIN GUDANG: TOP APP BAR DENGAN PROFIL & AKSI */}
      {isGudang && (
        <MobileHeader
          dbConnected={dbConnected}
          onSwitchToDesktop={onSwitchToDesktop}
          activeUrgentCount={activeUrgentCount}
          notificationCount={notificationCount}
          onOpenNotifications={() => setIsNotificationOpen(true)}
          userRole={userRole}
          currentUser={currentUser}
          onLogout={onLogout}
          onOpenScanner={() => setIsGlobalScannerOpen(true)}
        />
      )}

      {/* 2. STICKY SUB-HEADER UNTUK ROLE NON-GUDANG */}
      {!isGudang && (
        activeSubView ? (
          <MobileSubHeader
            title={
              activeSubView === 'karyawan'
                ? 'Tim & Penjahit'
                : activeSubView === 'tim-cutting'
                ? 'Data Tim Cutting'
                : activeSubView === 'tim-qc'
                ? 'Data Tim QC'
                : activeSubView === 'tim-finishing'
                ? 'Data Tim Finishing'
                : activeSubView === 'bahan'
                ? 'Stok Bahan Baku'
                : activeSubView === 'kategori'
                ? 'Kategori Produk'
                : activeSubView === 'pembayaran-upah'
                ? 'Pembayaran Upah'
                : activeSubView === 'kasbon'
                ? 'Kasbon Karyawan'
                : 'Laporan Gudang Jadi'
            }
            subtitle={
              activeSubView === 'karyawan'
                ? 'Tenaga Kerja Produksi'
                : activeSubView === 'tim-cutting'
                ? 'Master Tim Potong & Akun Login'
                : activeSubView === 'tim-qc'
                ? 'Master Tim QC & Akun Login'
                : activeSubView === 'tim-finishing'
                ? 'Master Tim Finishing & Akun Login'
                : activeSubView === 'bahan'
                ? 'Kain, Benang & Material'
                : activeSubView === 'kategori'
                ? 'Master Kelompok & Ongkos'
                : activeSubView === 'pembayaran-upah'
                ? 'Upah Cutting, Jahit, QC & Finishing'
                : activeSubView === 'kasbon'
                ? 'Pinjaman & Potong Upah'
                : 'Stok Fisik Siap Jual'
            }
            badgeText={
              activeSubView === 'karyawan'
                ? `${employees.length} Orang`
                : activeSubView === 'tim-cutting'
                ? 'Cutting'
                : activeSubView === 'tim-qc'
                ? 'QC'
                : activeSubView === 'tim-finishing'
                ? 'Finishing'
                : activeSubView === 'bahan'
                ? `${bahan.length} Jenis`
                : activeSubView === 'kategori'
                ? `${categories.length} Kategori`
                : activeSubView === 'pembayaran-upah'
                ? 'Borongan'
                : activeSubView === 'kasbon'
                ? 'Kasbon'
                : `${products.length} SKU`
            }
            onBack={() => navigateMobile('home', null)}
          />
        ) : (
          mobileTab !== 'home' && (
            <>
              {mobileTab === 'antrean' && (
                <MobileSubHeader
                  title="Antrean Produksi"
                  subtitle={`${activeOrderCount} order aktif berjalan`}
                  badgeText={`${antreanList.length} Total`}
                  onBack={() => navigateMobile('home', null)}
                />
              )}

              {mobileTab === 'mutasi' && (
                <MobileSubHeader
                  title="Mutasi Stok"
                  subtitle="Riwayat Keluar & Masuk Fisik"
                  badgeText={`${mutasiList.length + mutasiGudangJadiList.length} Mutasi`}
                  onBack={() => navigateMobile('home', null)}
                />
              )}

              {mobileTab === 'produk' && (
                <MobileSubHeader
                  title="Katalog Produk"
                  subtitle="Master SKU, Varian & Ukuran"
                  badgeText={`${products.length} SKU`}
                  onBack={() => navigateMobile('home', null)}
                />
              )}
            </>
          )
        )
      )}

      {/* 3. BODY KONTEN (SCROLL MANDIRI) */}
      <main className="flex-1 overflow-y-auto pb-24 scrollbar-thin">
        {/* KHUSUS ADMIN GUDANG: HANYA ADA 2 HALAMAN (SPK & MUTASI GUDANG) */}
        {isGudang ? (
          <div className="p-3.5">
            {mobileTab === 'mutasi' ? (
              <MutasiMobile
                mutasiList={mutasiList}
                mutasiGudangJadiList={mutasiGudangJadiList}
                isGudang={true}
              />
            ) : (
              <AntreanMobile
                antreanList={antreanList}
                products={products}
                onOpenAddAntrean={() => setIsAddAntreanOpen(true)}
                onNextStatus={handleOpenNextStatus}
                onOpenScanner={() => setIsGlobalScannerOpen(true)}
                isGudang={true}
              />
            )}
          </div>
        ) : activeSubView ? (
          /* SUB VIEW JIKA DIPILIH DARI MENU SHEET / GRID UNTUK NON-GUDANG */
          <div className="space-y-3 p-3.5">
            {activeSubView === 'karyawan' && <KaryawanMobile employees={employees} />}
            {activeSubView === 'tim-cutting' && <TimDivisiMobile type="cutting" />}
            {activeSubView === 'tim-qc' && <TimDivisiMobile type="qc" />}
            {activeSubView === 'tim-finishing' && <TimDivisiMobile type="finishing" />}
            {activeSubView === 'bahan' && <BahanMobile bahan={bahan} />}
            {activeSubView === 'kategori' && <KategoriMobile categories={categories} />}
            {activeSubView === 'laporan' && <LaporanMobile products={products} />}
            {activeSubView === 'pembayaran-upah' && (
              <PembayaranUpahMobile onBack={() => navigateMobile('home', null)} />
            )}
            {activeSubView === 'kasbon' && (
              <KasbonMobile onBack={() => navigateMobile('home', null)} />
            )}
          </div>
        ) : (
          <>
            {/* TAB UTAMA BERANDA: HEADER MENYATU DI ATAS DENGAN LENGKUNG SEMPURNA */}
            {mobileTab === 'home' && (
              <div>
                <MobileHeader
                  dbConnected={dbConnected}
                  onSwitchToDesktop={onSwitchToDesktop}
                  activeUrgentCount={activeUrgentCount}
                  notificationCount={notificationCount}
                  onOpenNotifications={() => setIsNotificationOpen(true)}
                  userRole={userRole}
                  currentUser={currentUser}
                  onLogout={onLogout}
                  onOpenScanner={() => setIsGlobalScannerOpen(true)}
                />
                <div className="px-3.5">
                  <DashboardMobile
                    antreanList={antreanList}
                    products={products}
                    bahan={bahan}
                    employees={employees}
                    categories={categories}
                    userRole={userRole}
                    currentUser={currentUser}
                    onNavigate={(tab) => {
                      if (['karyawan', 'bahan', 'kategori', 'laporan', 'pembayaran-upah', 'kasbon'].includes(tab)) {
                        navigateMobile('menu', tab);
                      } else {
                        navigateMobile(tab, null);
                      }
                    }}
                    onOpenAddAntrean={() => setIsAddAntreanOpen(true)}
                    onNextStatus={handleOpenNextStatus}
                    onSwitchToDesktop={onSwitchToDesktop}
                  />
                </div>
              </div>
            )}

            {/* TAB ANTREAN PRODUKSI */}
            {mobileTab === 'antrean' && (
              <div className="p-3.5">
                <AntreanMobile
                  antreanList={antreanList}
                  products={products}
                  onOpenAddAntrean={() => setIsAddAntreanOpen(true)}
                  onNextStatus={handleOpenNextStatus}
                  onOpenScanner={() => setIsGlobalScannerOpen(true)}
                  isGudang={isGudang}
                  userRole={userRole}
                />
              </div>
            )}

            {/* TAB MUTASI STOK BAHAN & GUDANG JADI */}
            {mobileTab === 'mutasi' && (
              <div className="p-3.5">
                <MutasiMobile
                  mutasiList={mutasiList}
                  mutasiGudangJadiList={mutasiGudangJadiList}
                  isGudang={isGudang}
                />
              </div>
            )}

            {/* TAB KATALOG PRODUK */}
            {mobileTab === 'produk' && (
              <div className="p-3.5">
                <ProdukMobile products={products} categories={categories} />
              </div>
            )}
          </>
        )}
      </main>

      {/* 4. BOTTOM NAVIGATION BAR */}
      <MobileNavigation
        activeTab={activeSubView ? 'menu' : mobileTab}
        onSelectTab={(tab) => {
          navigateMobile(tab, null);
        }}
        onOpenAddAntrean={() => setIsAddAntreanOpen(true)}
        onOpenMenu={() => setIsMenuOpen(true)}
        activeOrderCount={activeOrderCount}
        isGudang={isGudang}
      />

      {/* 5. MODAL BOTTOM SHEET PROFIL & MENU LENGKAP */}
      <MobileMenuSheet
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onSelectSubView={(sub) => {
          navigateMobile('menu', sub);
          setIsMenuOpen(false);
        }}
        onSelectTab={(tab) => {
          navigateMobile(tab, null);
          setIsMenuOpen(false);
        }}
        onSwitchToDesktop={onSwitchToDesktop}
        employeeCount={employees.length}
        bahanCount={bahan.length}
        categoryCount={categories.length}
        userRole={userRole}
        currentUser={currentUser}
        onLogout={onLogout}
        isGudang={isGudang}
      />

      {/* 6. MODAL FORM TAMBAH ANTREAN / BUAT SPK */}
      <AddAntreanModalMobile
        isOpen={isAddAntreanOpen}
        onClose={() => setIsAddAntreanOpen(false)}
        products={products}
        bahan={bahan}
        onAntreanCreated={handleAntreanCreated}
        isGudang={isGudang}
      />

      {/* 6. MODAL SERAH TAHAPAN PRODUKSI SOP MOBILE */}
      {selectedNextStatusItem && (
        <LanjutTahapModalMobile
          isOpen={Boolean(selectedNextStatusItem)}
          item={selectedNextStatusItem}
          employees={employees}
          products={products}
          currentUser={currentUser}
          onClose={() => setSelectedNextStatusItem(null)}
          onSuccess={handleRefreshAntrean}
        />
      )}

      {/* 7. MODAL PUSAT NOTIFIKASI OPERASIONAL MOBILE */}
      <MobileNotificationModal
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        antreanList={antreanList}
        bahan={bahan}
        products={products}
        onNavigateToAntrean={() => {
          navigateMobile('antrean', null);
        }}
        onNavigateToBahan={() => {
          navigateMobile('menu', 'bahan');
        }}
        onNavigateToProduk={() => {
          navigateMobile('produk', null);
        }}
      />
      {/* 8. MODAL SCANNER QR / BARCODE KAMERA MOBILE (AUTO-SIMPAN TANPA FORM) */}
      <ScannerModal
        isOpen={isGlobalScannerOpen}
        onClose={() => setIsGlobalScannerOpen(false)}
        division={userRole === 'cutting' ? 'cutting' : userRole === 'jahit' ? 'jahit' : userRole === 'qc' ? 'qc' : userRole === 'finishing' ? 'finishing' : 'general'}
        antreanList={antreanList}
        currentUser={currentUser}
        autoSubmit={true}
        onActionSuccess={handleAutoScanMobile}
      />
    </div>
  );
}
