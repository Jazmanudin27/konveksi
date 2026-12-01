import React, { useState, useEffect } from 'react';
import Sidebar from './components/layout/Sidebar';
import TopHeader from './components/layout/TopHeader';
import Produk from './views/desktop/Produk';
import Kategori from './views/desktop/Kategori';
import Karyawan from './views/desktop/Karyawan';
import Bahan from './views/desktop/Bahan';
import MutasiBahan from './views/desktop/MutasiBahan';
import MutasiGudangJadi from './views/desktop/MutasiGudangJadi';
import Antrean from './views/desktop/Antrean';
import LaporanStokGudang from './views/desktop/LaporanStokGudang';
import PembayaranUpah from './views/desktop/pembayaran';
import Kasbon from './views/desktop/Kasbon';
import Penjahit from './views/desktop/Penjahit';
import TimCutting from './views/desktop/TimCutting';
import TimQc from './views/desktop/TimQc';
import TimFinishing from './views/desktop/TimFinishing';
import PermintaanProduksiGudang from './views/desktop/PermintaanProduksiGudang';
import DashboardWelcome from './views/desktop/DashboardWelcome';
import MobileApp from './views/mobile/MobileApp';
import CustomerTracking from './views/tracking/CustomerTracking';
import PrintLabelsPage from './views/print/PrintLabelsPage';
import Users from './views/desktop/Users';
import DivisiCutting from './views/desktop/divisi/DivisiCutting';
import DivisiJahit from './views/desktop/divisi/DivisiJahit';
import DivisiQC from './views/desktop/divisi/DivisiQC';
import DivisiFinishing from './views/desktop/divisi/DivisiFinishing';
import Login from './views/auth/Login';
import InstallAppModal from './components/common/InstallAppModal';
import { usePwaInstall } from './hooks/usePwaInstall';
import { api } from './services/api';
import { Swal } from './utils/swal';
import { USER_ROLES } from './constants/userRoles';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  // Hook PWA Install Google Chrome
  const {
    deferredPrompt,
    isInstallable,
    isInstalled,
    showModal: showInstallModal,
    openInstallModal,
    closeInstallModal,
  } = usePwaInstall();

  // Deteksi otomatis perangkat: HP -> Mobile, Laptop/PC -> Desktop
  const detectMobileDevice = () => {
    if (typeof window === 'undefined') return false;
    const isSmallScreen = window.innerWidth < 768;
    const isPhoneUA = /Android|iPhone|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent || ''
    );
    return isSmallScreen || (isPhoneUA && window.innerWidth < 1024);
  };

  const [isMobileView, setIsMobileView] = useState(detectMobileDevice);

  // Otomatis menyesuaikan saat ukuran layar berubah / rotasi HP
  useEffect(() => {
    try {
      localStorage.removeItem('konveksi_view_mode');
    } catch (_) {}

    const handleResize = () => {
      setIsMobileView(detectMobileDevice());
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const toggleViewMode = (mobile) => {
    setIsMobileView(mobile);
    // Sinkronisasi data real-time saat berpindah sementara antara mobile & desktop
    api.getAntrean().then((fresh) => {
      if (Array.isArray(fresh)) setAntreanList(fresh);
    }).catch(() => {});
  };

  // Daftar menu navigasi yang valid
  const VALID_MENUS = [
    'dashboard',
    'products',
    'categories',
    'penjahit',
    'tim-cutting',
    'tim-qc',
    'tim-finishing',
    'employees',
    'bahan',
    'mutasi-bahan',
    'mutasi-gudang-jadi',
    'permintaan-produksi',
    'antrean',
    'laporan-stok-gudang',
    'pembayaran-upah',
    'kasbon',
    'users',
    'divisi-cutting',
    'divisi-jahit',
    'divisi-qc',
    'divisi-finishing',
  ];

  // Ambil menu aktif terakhir dari URL hash atau localStorage agar tidak reset saat refresh
  const getTrackingInfoFromHash = () => {
    try {
      const hash = window.location.hash.replace('#', '').trim();
      if (hash.startsWith('track/') || hash.startsWith('tracking/')) {
        const parts = hash.split('/');
        return { isTracking: true, noAntrian: decodeURIComponent(parts.slice(1).join('/') || '') };
      }
      if (hash === 'track' || hash === 'tracking') {
        const urlParams = new URLSearchParams(window.location.search);
        return { isTracking: true, noAntrian: urlParams.get('no') || '' };
      }
    } catch (_) {}
    return { isTracking: false, noAntrian: '' };
  };

  const [trackingInfo, setTrackingInfo] = useState(getTrackingInfoFromHash);

  const getPrintLabelsInfoFromHash = () => {
    try {
      const hash = window.location.hash.replace('#', '').trim();
      if (hash.startsWith('print-labels/')) {
        const id = decodeURIComponent(hash.slice('print-labels/'.length) || '');
        if (id) return { isPrintLabels: true, id };
      }
    } catch (_) {}
    return { isPrintLabels: false, id: '' };
  };

  const [printLabelsInfo, setPrintLabelsInfo] = useState(getPrintLabelsInfoFromHash);

  const getInitialMenu = () => {
    try {
      const hash = window.location.hash.replace('#', '').trim();
      if (hash && VALID_MENUS.includes(hash)) return hash;
      const saved = localStorage.getItem('konveksi_active_menu');
      if (saved && VALID_MENUS.includes(saved)) return saved;
    } catch (_) {}
    return 'dashboard';
  };

  const [activeMenu, setActiveMenuState] = useState(getInitialMenu);

  // Status Login Pengguna (Tersimpan di localStorage konveksi_user)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('konveksi_user');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });

  // Role User: 6 Role (superadmin, gudang, cutting, jahit, qc, finishing) tersimpan di localStorage
  const [userRole, setUserRole] = useState(() => {
    try {
      const savedUser = localStorage.getItem('konveksi_user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        if (u.role) return u.role;
      }
      return localStorage.getItem('konveksi_user_role') || 'superadmin';
    } catch (_) {
      return 'superadmin';
    }
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('konveksi_user', JSON.stringify(user));
      localStorage.setItem('konveksi_user_role', user.role || 'superadmin');
    } catch (_) {}
    const roleKey = user.role || 'superadmin';
    setUserRole(roleKey);
    const config = USER_ROLES[roleKey];
    setActiveMenu(config?.defaultMenu || 'dashboard');
    Swal.toast(`Selamat datang, ${user.nama} (${roleKey})!`);
  };

  const handleLogout = async () => {
    const res = await Swal.confirm(
      'Keluar dari Akun?',
      'Anda harus login kembali dengan username & password untuk mengakses sistem.'
    );
    if (res.isConfirmed) {
      setCurrentUser(null);
      try {
        localStorage.removeItem('konveksi_user');
      } catch (_) {}
      Swal.toast('Berhasil keluar.');
    }
  };

  const handleRoleChange = (newRole) => {
    setUserRole(newRole);
    try {
      localStorage.setItem('konveksi_user_role', newRole);
    } catch (_) {}
    const config = USER_ROLES[newRole];
    if (config && Array.isArray(config.allowedMenus)) {
      if (!config.allowedMenus.includes(activeMenu)) {
        setActiveMenu(config.defaultMenu || 'dashboard');
      }
    }
  };

  const setActiveMenu = (menuKey) => {
    if (!VALID_MENUS.includes(menuKey)) return;
    setActiveMenuState(menuKey);
    try {
      localStorage.setItem('konveksi_active_menu', menuKey);
      if (window.location.hash !== `#${menuKey}`) {
        window.location.hash = menuKey;
      }
    } catch (_) {}
  };

  // Proteksi Akses Menu Sesuai Role (Misal: Admin Cutting hanya boleh ke halaman Cutting)
  useEffect(() => {
    if (printLabelsInfo.isPrintLabels || trackingInfo.isTracking) return;
    const config = USER_ROLES[userRole];
    if (config && Array.isArray(config.allowedMenus) && config.allowedMenus.length > 0) {
      if (!config.allowedMenus.includes(activeMenu)) {
        setActiveMenu(config.defaultMenu || 'dashboard');
      }
    }
  }, [userRole, activeMenu, printLabelsInfo.isPrintLabels, trackingInfo.isTracking]);

  // Sinkronisasi event navigasi URL Hash & tombol Back/Forward browser
  useEffect(() => {
    const onHashChange = () => {
      const printLbl = getPrintLabelsInfoFromHash();
      setPrintLabelsInfo(printLbl);
      if (printLbl.isPrintLabels) return;

      const track = getTrackingInfoFromHash();
      setTrackingInfo(track);
      if (track.isTracking) return;

      const hash = window.location.hash.replace('#', '').trim();
      if (hash && VALID_MENUS.includes(hash)) {
        setActiveMenuState(hash);
        try {
          localStorage.setItem('konveksi_active_menu', hash);
        } catch (_) {}
      }
    };

    window.addEventListener('hashchange', onHashChange);

    try {
      if (!window.location.hash && !trackingInfo.isTracking && activeMenu) {
        window.history.replaceState(null, '', `#${activeMenu}`);
      }
      localStorage.setItem('konveksi_active_menu', activeMenu);
    } catch (_) {}

    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Central Shared State Relasi Produk & Kategori & Karyawan & Master Baru & Mutasi & Antrean
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [jasa, setJasa] = useState([]);
  const [bahan, setBahan] = useState([]);
  const [mutasiList, setMutasiList] = useState([]);
  const [mutasiGudangJadiList, setMutasiGudangJadiList] = useState([]);
  const [antreanList, setAntreanList] = useState([]);

  // Ambil data real-time dari SQLite Database Backend saat aplikasi dibuka
  useEffect(() => {
    let isMounted = true;
    async function fetchFromDatabase() {
      try {
        const [
          cats,
          bhns,
          prds,
          emps,
          jsas,
          muts,
          mgj,
          ants,
        ] = await Promise.all([
          api.getCategories().catch(() => null),
          api.getBahan().catch(() => null),
          api.getProducts().catch(() => null),
          api.getEmployees().catch(() => null),
          api.getJasa().catch(() => null),
          api.getMutasiBahan().catch(() => null),
          api.getMutasiGudangJadi().catch(() => null),
          api.getAntrean().catch(() => null),
        ]);

        if (!isMounted) return;

        let hasData = false;
        if (Array.isArray(cats)) {
          const mergedCats = cats.map((c) => ({
            ...c,
            hargaPotong: Number(c.hargaPotong || c.harga_potong || 0),
          }));
          setCategories(mergedCats);
          hasData = true;
        }
        if (Array.isArray(bhns)) {
          setBahan(bhns);
          hasData = true;
        }
        if (Array.isArray(prds)) {
          const mergedPrds = prds.map((p) => ({
            ...p,
            hargaPotong: Number(p.hargaPotong || p.harga_potong || 0),
          }));
          setProducts(mergedPrds);
          hasData = true;
        }
        if (Array.isArray(emps)) { setEmployees(emps); hasData = true; }
        if (Array.isArray(jsas)) { setJasa(jsas); hasData = true; }
        if (Array.isArray(muts)) {
          setMutasiList(muts);
          hasData = true;
        }
        if (Array.isArray(mgj)) { setMutasiGudangJadiList(mgj); hasData = true; }
        if (Array.isArray(ants)) {
          setAntreanList(ants);
          hasData = true;
        }

        setDbConnected(hasData);
        if (hasData) {
          console.log('✅ Terhubung ke database SQLite (konveksi.db)');
        }
      } catch (err) {
        console.warn('Backend SQLite belum aktif / offline, menggunakan mock lokal:', err);
        if (isMounted) setDbConnected(false);
      }
    }

    fetchFromDatabase();

    // Auto-sync polling setiap 6 detik & saat tab/jendela aktif agar Mobile & Desktop selalu realtime sinkron
    const syncInterval = setInterval(() => {
      api.getAntrean()
        .then((fresh) => {
          if (isMounted && Array.isArray(fresh)) {
            setAntreanList(fresh);
          }
        })
        .catch(() => {});
    }, 6000);

    const handleFocusSync = () => {
      api.getAntrean()
        .then((fresh) => {
          if (isMounted && Array.isArray(fresh)) {
            setAntreanList(fresh);
          }
        })
        .catch(() => {});
    };

    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);

    return () => {
      isMounted = false;
      clearInterval(syncInterval);
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, []);


  // Tambah Kategori Baru (State + API SQLite)
  const handleAddCategory = (newCat) => {
    setCategories((prev) => [newCat, ...prev]);
    api.createCategory(newCat).catch((e) => console.warn('Gagal simpan kategori ke API SQLite:', e));
  };

  // Update Kategori & Sinkronkan Nama Kategori ke Produk yang Berelasi (State + API SQLite)
  const handleUpdateCategory = (updatedCat, oldName) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === updatedCat.id ? { ...updatedCat, id: c.id } : c))
    );
    api.updateCategory(updatedCat.id, updatedCat).catch((e) => console.warn('Gagal update kategori ke API SQLite:', e));

    if (oldName && oldName !== updatedCat.nama) {
      setProducts((prev) =>
        prev.map((p) => (p.kategori === oldName ? { ...p, kategori: updatedCat.nama } : p))
      );
    }
  };

  // Hapus Kategori (State + API SQLite)
  const handleDeleteCategory = (catId, catName) => {
    setCategories((prev) => prev.filter((c) => c.id !== catId));
    api.deleteCategory(catId).catch((e) => console.warn('Gagal hapus kategori dari API SQLite:', e));
  };

  // Tampilan Khusus Cetak Label QR Per Produk di Tab Baru (target="_blank")
  if (printLabelsInfo.isPrintLabels) {
    return <PrintLabelsPage antreanId={printLabelsInfo.id} />;
  }

  // Tampilan Khusus Live Tracking Pesanan Pelanggan (Public Customer Portal)
  if (trackingInfo.isTracking) {
    return (
      <CustomerTracking
        initialNoAntrian={trackingInfo.noAntrian}
        onBackToApp={() => {
          window.location.hash = '#dashboard';
          setTrackingInfo({ isTracking: false, noAntrian: '' });
        }}
      />
    );
  }

  // Jika Belum Login -> Tampilkan Halaman Login Pengguna
  if (!currentUser) {
    return (
      <>
        <Login
          onLoginSuccess={handleLoginSuccess}
          onOpenInstallModal={openInstallModal}
        />
        <InstallAppModal
          isOpen={showInstallModal}
          onClose={closeInstallModal}
          deferredPrompt={deferredPrompt}
        />
      </>
    );
  }

  if (isMobileView) {
    return (
      <>
        <MobileApp
          products={products}
          setProducts={setProducts}
          categories={categories}
          setCategories={setCategories}
          employees={employees}
          setEmployees={setEmployees}
          bahan={bahan}
          setBahan={setBahan}
          antreanList={antreanList}
          setAntreanList={setAntreanList}
          mutasiList={mutasiList}
          setMutasiList={setMutasiList}
          mutasiGudangJadiList={mutasiGudangJadiList}
          setMutasiGudangJadiList={setMutasiGudangJadiList}
          dbConnected={dbConnected}
          onSwitchToDesktop={() => toggleViewMode(false)}
          userRole={userRole}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
        <InstallAppModal
          isOpen={showInstallModal}
          onClose={closeInstallModal}
          deferredPrompt={deferredPrompt}
        />
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f1f5f9] font-sans text-slate-800">
      {/* Sidebar Drawer Navigasi (Slide-over, Fullscreen default) */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeMenu={activeMenu}
        onSelectMenu={(menuKey) => setActiveMenu(menuKey)}
        userRole={userRole}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Content Area (Area Scroll Mandiri) */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <TopHeader
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenInstallModal={openInstallModal}
          isInstalled={isInstalled}
        />

        <main className="flex-1 p-2.5 sm:p-3 overflow-y-auto overflow-x-hidden scrollbar-thin">
          {activeMenu === 'dashboard' && (
            <DashboardWelcome
              products={products}
              categories={categories}
              employees={employees}
              bahan={bahan}
              antreanList={antreanList}
              mutasiList={mutasiList}
              mutasiGudangJadiList={mutasiGudangJadiList}
              onNavigate={(menu) => setActiveMenu(menu)}
            />
          )}
          {activeMenu === 'products' && (
            <Produk
              products={products}
              setProducts={setProducts}
              categories={categories}
              bahan={bahan}
            />
          )}
          {activeMenu === 'categories' && (
            <Kategori
              categories={categories}
              products={products}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}
          {activeMenu === 'penjahit' && (
            <Penjahit
              employees={employees}
              setEmployees={setEmployees}
            />
          )}
          {activeMenu === 'tim-cutting' && (
            <TimCutting />
          )}
          {activeMenu === 'tim-qc' && (
            <TimQc />
          )}
          {activeMenu === 'tim-finishing' && <TimFinishing />}
          {activeMenu === 'employees' && (
            <Karyawan
              employees={employees}
              setEmployees={setEmployees}
            />
          )}
          {activeMenu === 'bahan' && (
            <Bahan
              bahan={bahan}
              setBahan={setBahan}
            />
          )}
          {activeMenu === 'mutasi-bahan' && (
            <MutasiBahan
              mutasiList={mutasiList}
              setMutasiList={setMutasiList}
              bahanList={bahan}
              setBahanList={setBahan}
            />
          )}
          {activeMenu === 'mutasi-gudang-jadi' && (
            <MutasiGudangJadi
              mutasiList={mutasiGudangJadiList}
              setMutasiList={setMutasiGudangJadiList}
              products={products}
            />
          )}
          {activeMenu === 'permintaan-produksi' && (
            <PermintaanProduksiGudang
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              bahan={bahan}
              jasa={jasa}
              mutasiGudangJadiList={mutasiGudangJadiList}
              setMutasiGudangJadiList={setMutasiGudangJadiList}
              onNavigateToMutasiGudang={() => setActiveMenu('mutasi-gudang-jadi')}
            />
          )}
          {activeMenu === 'antrean' && (
            <Antrean
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              employees={employees}
              jasa={jasa}
              bahan={bahan}
              userRole={userRole}
              currentUser={currentUser}
              onNavigateToMutasiGudang={() => setActiveMenu('mutasi-gudang-jadi')}
            />
          )}
          {activeMenu === 'laporan-stok-gudang' && (
            <LaporanStokGudang
              products={products}
              mutasiGudangJadiList={mutasiGudangJadiList}
              categories={categories}
            />
          )}
          {activeMenu === 'pembayaran-upah' && (
            <PembayaranUpah
              employees={employees}
              antreanList={antreanList}
            />
          )}
          {activeMenu === 'kasbon' && (
            <Kasbon
              employees={employees}
            />
          )}
          {activeMenu === 'users' && (
            <Users />
          )}
          {activeMenu === 'divisi-cutting' && (
            <DivisiCutting
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              employees={employees}
              currentUser={currentUser}
              userRole={userRole}
            />
          )}
          {activeMenu === 'divisi-jahit' && (
            <DivisiJahit
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              employees={employees}
              jasa={jasa}
              currentUser={currentUser}
              userRole={userRole}
            />
          )}
          {activeMenu === 'divisi-qc' && (
            <DivisiQC
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              employees={employees}
              currentUser={currentUser}
            />
          )}
          {activeMenu === 'divisi-finishing' && (
            <DivisiFinishing
              antreanList={antreanList}
              setAntreanList={setAntreanList}
              products={products}
              employees={employees}
              mutasiGudangJadiList={mutasiGudangJadiList}
              setMutasiGudangJadiList={setMutasiGudangJadiList}
              currentUser={currentUser}
              userRole={userRole}
              onNavigateToMutasiGudang={() => setActiveMenu('mutasi-gudang-jadi')}
            />
          )}
        </main>
      </div>

      {/* Modal PWA Install Chrome */}
      <InstallAppModal
        isOpen={showInstallModal}
        onClose={closeInstallModal}
        deferredPrompt={deferredPrompt}
      />
    </div>
  );
}
