import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Package,
  CheckCircle2,
  Clock,
  Shirt,
  RefreshCw,
  Plus,
  Search,
  Layers,
  Eye,
  Edit3,
  Trash2,
  PackageOpen,
  X,
  Check,
  AlertTriangle,
  AlertCircle,
  Upload,
  Box,
  Copy,
  Tag,
  Store,
  CheckCheck,
  Maximize2,
  Minimize2,
  Sparkles,
  QrCode,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  ListFilter,
  Folders,
  Image as ImageIcon,
} from "lucide-react";
import { api } from "../../services/api";
import { Swal } from "../../utils/swal";
import ImportProdukModal from "./produk/ImportProdukModal";
import { compressImageFileToDataUrl } from "../../utils/imageUpload";

const PRODUCT_STATUSES = [
  { value: 'Aktif', label: 'Aktif', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'Produksi', label: 'Produksi', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'Sample', label: 'Sample', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'Habis', label: 'Habis', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export function getSmartColorHex(varianName, fallbackHex) {
  if (
    fallbackHex &&
    fallbackHex !== "#111827" &&
    fallbackHex !== "#64748b" &&
    fallbackHex !== "#000000" &&
    fallbackHex !== ""
  ) {
    return fallbackHex;
  }
  const name = String(varianName || "").toLowerCase().trim();
  if (name.includes("hitam") || name.includes("black")) return "#1e293b";
  if (name.includes("putih") || name.includes("white") || name.includes("bw") || name.includes("broken white")) return "#f8fafc";
  if (name.includes("khaki") || name.includes("kaki")) return "#c3b091";
  if (name.includes("dove") || name.includes("grey") || name.includes("abu")) return "#94a3b8";
  if (name.includes("biskuit") || name.includes("biscuit")) return "#dfb88c";
  if (name.includes("tanah") || name.includes("cookies") || name.includes("bata") || name.includes("teracotta")) return "#b87333";
  if (name.includes("milo") || name.includes("coklat") || name.includes("brown")) return "#795548";
  if (name.includes("burgundy") || name.includes("wine")) return "#800020";
  if (name.includes("hazel")) return "#8e7618";
  if (name.includes("maroon") || name.includes("maron")) return "#881337";
  if (name.includes("caramel") || name.includes("karamel")) return "#c68a4c";
  if (name.includes("navy") || name.includes("dongker")) return "#1e3a8a";
  if (name.includes("sage")) return "#849673";
  if (name.includes("denim") || name.includes("biru") || name.includes("blue")) return "#2563eb";
  if (name.includes("dusty") || name.includes("pink") || name.includes("rose") || name.includes("fanta")) return "#f43f5e";
  if (name.includes("army") || name.includes("lumut") || name.includes("olive")) return "#3f4f24";
  if (name.includes("mocca") || name.includes("moka")) return "#a2836e";
  if (name.includes("coksu")) return "#d2b48c";
  if (name.includes("kuning") || name.includes("yellow") || name.includes("mustard")) return "#eab308";
  if (name.includes("merah") || name.includes("red")) return "#dc2626";
  if (name.includes("hijau") || name.includes("green") || name.includes("mint")) return "#16a34a";
  if (name.includes("lilac") || name.includes("ungu") || name.includes("purple") || name.includes("lavender")) return "#a855f7";
  if (name.includes("cream") || name.includes("krem")) return "#fef08a";
  if (name.includes("tosca") || name.includes("toska")) return "#0d9488";
  if (name.includes("silver")) return "#cbd5e1";
  if (name.includes("gold") || name.includes("emas")) return "#d97706";
  return fallbackHex || "#64748b";
}

export default function Produk({
  products: propProducts,
  setProducts: propSetProducts,
  categories: propCategories = [],
  bahan: propBahan = [],
}) {
  const [localProducts, setLocalProducts] = useState([]);
  const products = propProducts || localProducts;
  const setProducts = propSetProducts || setLocalProducts;
  const categories = propCategories;

  // Bahan Baku State & Loader
  const [bahanList, setBahanList] = useState(propBahan || []);

  useEffect(() => {
    if (propBahan && propBahan.length > 0) {
      setBahanList(propBahan);
    } else {
      api.getBahan()
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) setBahanList(data);
        })
        .catch(() => {});
    }
  }, [propBahan]);

  // Filter States
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBahan, setFilterBahan] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterUkuran, setFilterUkuran] = useState("");
  const [filterTipe, setFilterTipe] = useState("");
  const [filterToko, setFilterToko] = useState("");
  const [perPage, setPerPage] = useState("25");
  const [currentPage, setCurrentPage] = useState(1);

  // View Mode: 'master' (Tabel Group by SKU Induk) | 'etalase' (Shopee grouped per SKU Induk) | 'katalog' (Katalog Grid) | 'flat' (Tabel semua varian)
  const [viewMode, setViewMode] = useState("master");
  const [variantCardMode, setVariantCardMode] = useState("grid"); // 'grid' | 'table'
  const [colorFilter, setColorFilter] = useState({}); // { [skuInduk]: 'SEMUA' }
  const [expandedSkuInduk, setExpandedSkuInduk] = useState({});
  const [detailGroup, setDetailGroup] = useState(null);
  const [createPreset, setCreatePreset] = useState(null);

  // Checkbox Selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal States
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [isManageSizesOpen, setIsManageSizesOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Dynamic Sizes State
  const [sizes, setSizes] = useState([]);

  const loadSizes = async () => {
    try {
      const data = await api.getSizes();
      if (Array.isArray(data) && data.length > 0) {
        setSizes(data);
      }
    } catch (err) {
      console.warn("Gagal load sizes:", err);
    }
  };

  useEffect(() => {
    loadSizes();
  }, []);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Card & Tab Counts
  const counts = useMemo(() => {
    return {
      all: products.length,
      tersedia: products.filter((p) => (p.stok || 0) > 0).length,
      menipis: products.filter((p) => {
        const s = Number(p.stok || 0);
        const min = Number(p.minStok || 0);
        return s > 0 && s <= (min > 0 ? min : 20);
      }).length,
      habis: products.filter((p) => (p.stok || 0) === 0 || p.status === "Habis")
        .length,
      po: products.filter(
        (p) => p.status === "Produksi" || p.status === "Sample",
      ).length,
      ready: products.filter((p) => p.status === "Aktif").length,
    };
  }, [products]);

  // Filter Logic
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (activeTab === "TERSEDIA" && (item.stok || 0) <= 0) return false;
      if (activeTab === "MENIPIS") {
        const s = Number(item.stok || 0);
        const min = Number(item.minStok || 0);
        if (s === 0 || s > (min > 0 ? min : 20)) return false;
      }
      if (
        activeTab === "HABIS" &&
        (item.stok || 0) > 0 &&
        item.status !== "Habis"
      )
        return false;
      if (
        activeTab === "PO" &&
        item.status !== "Produksi" &&
        item.status !== "Sample"
      )
        return false;
      if (activeTab === "READY" && item.status !== "Aktif") return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match =
          item.sku.toLowerCase().includes(q) ||
          (item.skuInduk && item.skuInduk.toLowerCase().includes(q)) ||
          item.skuBahan.toLowerCase().includes(q) ||
          item.namaProduk.toLowerCase().includes(q) ||
          item.varian.toLowerCase().includes(q) ||
          (item.kategori && item.kategori.toLowerCase().includes(q));
        if (!match) return false;
      }

      if (filterBahan && !item.skuBahan.includes(filterBahan)) return false;
      if (filterKategori && item.kategori !== filterKategori) return false;
      if (filterStatus && item.status !== filterStatus) return false;
      if (filterUkuran) {
        const hasSize = Array.isArray(item.ukuran)
          ? item.ukuran.includes(filterUkuran)
          : item.ukuran === filterUkuran;
        if (!hasSize) return false;
      }

      return true;
    });
  }, [
    products,
    activeTab,
    searchTerm,
    filterBahan,
    filterKategori,
    filterStatus,
    filterUkuran,
  ]);

  // Daftar unik SKU Induk untuk autocomplete
  const allSkuIndukList = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      const val = (p.skuInduk || p.kategori || p.namaProduk || "").trim();
      if (val) set.add(val);
    });
    return Array.from(set).sort();
  }, [products]);

  // Kelompokkan Produk per SKU Induk (Shopee Etalase Style)
  const groupedSkuIndukList = useMemo(() => {
    const map = new Map();
    filteredProducts.forEach((item) => {
      const key = (item.skuInduk || item.kategori || item.namaProduk || "LAINNYA").trim();
      if (!map.has(key)) {
        map.set(key, {
          skuInduk: key,
          namaProduk: item.namaProduk,
          kategori: item.kategori || "-",
          skuBahan: item.skuBahan || "-",
          variants: [],
          totalStok: 0,
          minHarga: Infinity,
          maxHarga: -Infinity,
          minPotong: Infinity,
          maxPotong: -Infinity,
          colors: [],
        });
      }
      const grp = map.get(key);
      grp.variants.push(item);

      const stok = Number(item.stok || 0);
      grp.totalStok += stok;

      const harga = Number(item.harga || 0);
      if (harga < grp.minHarga) grp.minHarga = harga;
      if (harga > grp.maxHarga) grp.maxHarga = harga;

      const catMatch = categories.find((c) => c.nama === item.kategori);
      const potong = Number(
        item.hargaPotong !== undefined && item.hargaPotong !== null && Number(item.hargaPotong) > 0
          ? item.hargaPotong
          : catMatch && catMatch.hargaPotong
            ? catMatch.hargaPotong
            : HARGA_POTONG_MAP[item.kategori?.toUpperCase()] || 0
      );
      if (potong < grp.minPotong) grp.minPotong = potong;
      if (potong > grp.maxPotong) grp.maxPotong = potong;

      if (item.varian && !grp.colors.some((c) => c.name === item.varian)) {
        const smartHex = getSmartColorHex(item.varian, item.warnaHex);
        grp.colors.push({ name: item.varian, hex: smartHex });
      }
    });

    return Array.from(map.values()).map((g) => ({
      ...g,
      minHarga: g.minHarga === Infinity ? 0 : g.minHarga,
      maxHarga: g.maxHarga === -Infinity ? 0 : g.maxHarga,
      minPotong: g.minPotong === Infinity ? 0 : g.minPotong,
      maxPotong: g.maxPotong === -Infinity ? 0 : g.maxPotong,
    }));
  }, [filteredProducts, categories]);

  // Helper Expand / Collapse SKU Induk
  const isExpanded = (skuIndukKey) => {
    return Boolean(expandedSkuInduk[skuIndukKey]);
  };

  const toggleExpand = (skuIndukKey) => {
    setExpandedSkuInduk((prev) => ({
      ...prev,
      [skuIndukKey]: !prev[skuIndukKey],
    }));
  };

  const expandAll = (open) => {
    const next = {};
    groupedSkuIndukList.forEach((g) => {
      next[g.skuInduk] = open;
    });
    setExpandedSkuInduk(next);
  };

  // Pagination Logic (untuk Flat Table)
  const pageSize = Number(perPage) || 25;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, validCurrentPage, pageSize]);

  // Checkbox Handlers
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // CRUD Actions
  const handleOpenCreate = (preset = null) => {
    setEditingProduct(null);
    setCreatePreset(preset);
    setModalMode("create");
  };

  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    setModalMode("edit");
  };

  const handleSaveProduct = (formData) => {
    const syncSiblingImg = (list, saved) => {
      if (!saved.applyGambarToInduk || !saved.gambar || !saved.skuInduk) return list;
      return list.map((p) =>
        p.skuInduk === saved.skuInduk && !p.gambar
          ? { ...p, gambar: saved.gambar }
          : p,
      );
    };

    if (modalMode === "edit" && editingProduct) {
      setProducts((prev) => {
        const updated = prev.map((p) =>
          p.id === editingProduct.id ? { ...formData, id: p.id } : p,
        );
        return syncSiblingImg(updated, formData);
      });
      api
        .updateProduct(editingProduct.id, formData)
        .catch((e) => console.warn("Gagal update produk ke SQLite:", e));
      Swal.success(
        "Berhasil!",
        `Produk "${formData.namaProduk}" berhasil diperbarui.`,
      );
    } else {
      const newEntry = {
        ...formData,
        id: Date.now(),
      };
      setProducts((prev) => syncSiblingImg([newEntry, ...prev], formData));
      api
        .createProduct(formData)
        .catch((e) => console.warn("Gagal tambah produk ke SQLite:", e));
      Swal.success(
        "Berhasil!",
        `Produk "${formData.namaProduk}" (${formData.sku}) berhasil ditambahkan.`,
      );
    }
    setModalMode(null);
    setEditingProduct(null);
  };

  const handleDeleteProductPrompt = async (item) => {
    const res = await Swal.confirm(
      "Hapus Data Produk?",
      `Yakin ingin menghapus "${item.namaProduk}" (${item.sku})? Tindakan ini tidak dapat dibatalkan.`,
    );
    if (res.isConfirmed) {
      setProducts((prev) => prev.filter((p) => p.id !== item.id));
      api
        .deleteProduct(item.id)
        .catch((e) => console.warn("Gagal hapus produk dari SQLite:", e));
      Swal.success(
        "Terhapus!",
        `Produk "${item.namaProduk}" berhasil dihapus.`,
      );
    }
  };

  // Badge Status Style Helper
  const getBadgeClass = (status) => {
    const found = PRODUCT_STATUSES.find((s) => s.value === status);
    return found
      ? found.badgeClass
      : "bg-slate-50 text-slate-700 border-slate-200";
  };

  return (
    <div className="w-full space-y-2.5">
      {/* 1. HEADER CARD (PM HEADER STYLES) */}
      <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white rounded-lg p-2.5 sm:px-4 shadow-[0_2px_4px_rgba(2,132,199,0.2)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 text-white">
            <Box className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-extrabold text-white tracking-tight leading-tight">
                Data Induk Produk & Varian Stok
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-white/25 text-white text-[10px] font-extrabold">
                MASTER
              </span>
            </div>
            <p className="text-[11px] text-white/90 mt-0.5">
              Kelola data produk, SKU, varian, kategori, ukuran, dan status
              produksi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold shadow-xs transition-all cursor-pointer border border-emerald-400/30"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import / Update SKU</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 text-[#0284c7] rounded-md text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#0284c7]" />
            <span>Tambah</span>
          </button>
        </div>
      </div>

      {/* 3. FILTER BAR CARD (HIGH CONTRAST) */}
      <div className="bg-white border border-[#cbd5e1] rounded-lg p-2.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          <div className="relative lg:col-span-1 sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari SKU, Nama Produk, Varian..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#f8fafc] border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] focus:bg-white text-[#0f172a] transition-all"
            />
          </div>

          <div>
            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] text-[#334155] cursor-pointer"
            >
              <option value="">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id || cat.nama} value={cat.nama}>
                  {cat.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filterTipe}
              onChange={(e) => setFilterTipe(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] text-[#334155] cursor-pointer"
            >
              <option value="">Semua Tipe</option>
              <option value="Single">Single</option>
              <option value="Setelan">Setelan</option>
              <option value="Paket">Paket</option>
            </select>
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] text-[#334155] cursor-pointer"
            >
              <option value="">Semua Order</option>
              {PRODUCT_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] text-[#334155] cursor-pointer"
            >
              <option value="">Semua Stok</option>
              <option value="Aktif">Stok Tersedia</option>
              <option value="Habis">Stok Habis</option>
            </select>
          </div>

          <div>
            <select
              value={filterBahan}
              onChange={(e) => setFilterBahan(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0284c7] text-[#334155] cursor-pointer"
            >
              <option value="">Semua Bahan Kain</option>
              {bahanList && bahanList.length > 0 &&
                bahanList.map((b) => (
                  <option key={b.id || b.kodeBahan} value={b.kodeBahan}>
                    {b.kodeBahan} - {b.namaBahan}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* TOOLBAR TAMPILAN: TABEL SKU INDUK vs ETALASE SHOPEE vs KATALOG GRID vs TABEL SEMUA VARIAN */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-[#cbd5e1] rounded-xl p-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setViewMode("master")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "master"
                ? "bg-[#0284c7] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Tabel SKU Induk</span>
            <span
              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                viewMode === "master"
                  ? "bg-white/25 text-white"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {groupedSkuIndukList.length} Model
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("etalase")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "etalase"
                ? "bg-[#0284c7] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Etalase Shopee Style</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("katalog")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "katalog"
                ? "bg-[#0284c7] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Katalog Toko</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("flat")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "flat"
                ? "bg-[#0284c7] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>Tabel Semua Varian</span>
            <span
              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                viewMode === "flat"
                  ? "bg-white/25 text-white"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {filteredProducts.length} Varian
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span className="text-[11px] text-slate-500 font-medium mr-1 hidden md:inline">
            {filteredProducts.length} varian dalam {groupedSkuIndukList.length} SKU Induk
          </span>
          {viewMode === "etalase" && (
            <>
              <button
                type="button"
                onClick={() => expandAll(true)}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer shadow-2xs"
              >
                Buka Semua
              </button>
              <button
                type="button"
                onClick={() => expandAll(false)}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer shadow-2xs"
              >
                Tutup Semua
              </button>
            </>
          )}
        </div>
      </div>

      {/* ================= KONTEN SESUAI VIEW MODE ================= */}
      {viewMode === "master" ? (
        /* MODE 0: TABEL MASTER GROUP BY SKU INDUK (DATA MASTER KATEGORI PRODUK STYLE) */
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#2b3a4a] text-white font-bold text-xs tracking-wider uppercase">
                  <th className="py-2.5 px-2.5 text-center w-12 border-r border-[#3b4c5e] text-white font-bold">NO</th>
                  <th className="py-2.5 px-2.5 min-w-[130px] border-r border-[#3b4c5e] text-white font-bold">KODE / SKU INDUK</th>
                  <th className="py-2.5 px-2.5 min-w-[180px] border-r border-[#3b4c5e] text-white font-bold">NAMA PRODUK</th>
                  <th className="py-2.5 px-2.5 min-w-[120px] border-r border-[#3b4c5e] text-white font-bold">KATEGORI</th>
                  <th className="py-2.5 px-2.5 min-w-[140px] border-r border-[#3b4c5e] text-white font-bold">BAHAN KAIN</th>
                  <th className="py-2.5 px-2.5 text-right w-28 border-r border-[#3b4c5e] text-white font-bold">ONGKOS POTONG</th>
                  <th className="py-2.5 px-2.5 text-center w-28 border-r border-[#3b4c5e] text-white font-bold">TOTAL VARIAN</th>
                  <th className="py-2.5 px-2.5 text-center w-24 border-r border-[#3b4c5e] text-white font-bold">TOTAL STOK</th>
                  <th className="py-2.5 px-2.5 text-center w-20 border-r border-[#3b4c5e] text-white font-bold">STATUS</th>
                  <th className="py-2.5 px-2.5 text-center w-28 text-white font-bold">AKSI</th>
                </tr>
              </thead>
              <tbody className="font-medium text-slate-800 divide-y divide-slate-200">
                {groupedSkuIndukList.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="py-10 text-center text-slate-400">
                      <PackageOpen className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                      <p className="text-xs font-semibold">Tidak ada SKU Induk ditemukan</p>
                    </td>
                  </tr>
                ) : (
                  groupedSkuIndukList.map((group, idx) => (
                    <tr key={group.skuInduk} className="hover:bg-slate-50 transition-colors">
                      {/* NO */}
                      <td className="py-2 px-2 text-center text-slate-700 font-bold text-xs border-r border-slate-200/60">
                        {idx + 1}
                      </td>

                      {/* KODE / SKU INDUK */}
                      <td className="py-2 px-2.5 border-r border-slate-200/60">
                        <span className="font-mono font-bold text-xs text-[#0284c7]">
                          {group.skuInduk}
                        </span>
                      </td>

                      {/* NAMA PRODUK */}
                      <td className="py-2 px-2.5 font-bold text-slate-900 text-xs border-r border-slate-200/60">
                        <div className="flex items-center gap-1.5">
                          <Shirt className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate max-w-xs" title={group.namaProduk}>
                            {group.namaProduk}
                          </span>
                        </div>
                      </td>

                      {/* KATEGORI */}
                      <td className="py-2 px-2.5 border-r border-slate-200/60">
                        <span className="text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                          {group.kategori}
                        </span>
                      </td>

                      {/* BAHAN KAIN */}
                      <td className="py-2 px-2.5 text-slate-700 font-mono text-xs border-r border-slate-200/60">
                        {group.skuBahan || '-'}
                      </td>

                      {/* ONGKOS POTONG */}
                      <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 text-xs border-r border-slate-200/60">
                        Rp {group.minPotong.toLocaleString('id-ID')}
                      </td>

                      {/* TOTAL VARIAN */}
                      <td className="py-2 px-2.5 text-center border-r border-slate-200/60">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-bold">
                          {group.variants.length} Varian
                        </span>
                      </td>

                      {/* TOTAL STOK */}
                      <td className="py-2 px-2.5 text-center border-r border-slate-200/60">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${
                            group.totalStok > 10
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : group.totalStok > 0
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-rose-100 text-rose-800 border-rose-300'
                          }`}
                        >
                          {group.totalStok.toLocaleString('id-ID')} Pcs
                        </span>
                      </td>

                      {/* STATUS */}
                      <td className="py-2 px-2.5 text-center border-r border-slate-200/60">
                        <span className="inline-block px-2 py-0.5 rounded text-[10.5px] font-bold border bg-emerald-100 text-emerald-800 border-emerald-300">
                          Aktif
                        </span>
                      </td>

                      {/* AKSI */}
                      <td className="py-2 px-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Tombol Detail / Show */}
                          <button
                            type="button"
                            onClick={() => setDetailGroup(group)}
                            className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 rounded text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs active:scale-95"
                            title="Tampilkan rincian varian dengan SKU berbeda"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#0284c7]" />
                            <span>Detail</span>
                          </button>

                          {/* Tambah Varian */}
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenCreate({
                                skuInduk: group.skuInduk,
                                namaProduk: group.namaProduk,
                                kategori: group.kategori,
                                skuBahan: group.skuBahan,
                              })
                            }
                            className="p-1 rounded bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 border border-slate-200 transition-colors cursor-pointer"
                            title="Tambah Varian Baru ke SKU Induk ini"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === "katalog" ? (
        /* MODE 1: KATALOG GRID SHOPEE (STOREFRONT STYLE) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {groupedSkuIndukList.map((group) => {
            const previewColors = group.colors.slice(0, 7);
            const groupImg = group.variants.find((v) => v.gambar)?.gambar || "";

            return (
              <div
                key={group.skuInduk}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:shadow-lg hover:border-sky-300 transition-all flex flex-col justify-between space-y-3 group"
              >
                {/* Header Card */}
                <div>
                  {groupImg && (
                    <div className="mb-2.5 w-full h-32 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden">
                      <img
                        src={groupImg}
                        alt={group.namaProduk}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-black text-white bg-[#0369a1] px-2.5 py-0.5 rounded-md shadow-2xs tracking-wide">
                      {group.skuInduk}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                      {group.kategori}
                    </span>
                  </div>

                  <h3 className="font-black text-slate-900 text-sm mt-2 line-clamp-1 group-hover:text-[#0284c7] transition-colors">
                    {group.namaProduk}
                  </h3>
                  {group.skuBahan && group.skuBahan !== "-" && (
                    <div className="text-[10.5px] text-slate-400 font-mono mt-0.5">
                      Bahan: {group.skuBahan}
                    </div>
                  )}
                </div>

                {/* Color Swatches Palette */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <span>Pilihan Warna</span>
                    <span className="text-sky-700 font-extrabold">{group.variants.length} Varian</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {previewColors.map((c, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs inline-block ring-1 ring-white"
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                    {group.colors.length > 7 && (
                      <span className="text-[10px] font-extrabold text-slate-500 bg-white px-1.5 py-0.2 rounded border border-slate-200">
                        +{group.colors.length - 7}
                      </span>
                    )}
                  </div>
                </div>

                {/* Price & Stock Stats */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Harga Jual</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {group.minHarga === group.maxHarga
                        ? `Rp ${group.minHarga.toLocaleString("id-ID")}`
                        : `Rp ${group.minHarga.toLocaleString("id-ID")} - ${group.maxHarga.toLocaleString("id-ID")}`}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-medium">Ongkos Potong</span>
                    <span className="font-mono font-extrabold text-[#0284c7] text-xs">
                      Rp {group.minPotong.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span
                    className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg ${
                      group.totalStok > 20
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : group.totalStok > 0
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    Stok: {group.totalStok} Pcs
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("etalase");
                      setExpandedSkuInduk((p) => ({ ...p, [group.skuInduk]: true }));
                    }}
                    className="flex-1 py-1.5 px-2 bg-sky-50 hover:bg-sky-100 text-[#0284c7] rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border border-sky-200"
                  >
                    <span>Lihat Varian</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === "etalase" ? (
        /* MODE 2: ETALASE SKU INDUK (LIST MODEL + KARTU VARIAN MODERN) */
        <div className="space-y-3.5">
          {groupedSkuIndukList.length === 0 ? (
            <div className="bg-white border border-[#cbd5e1] rounded-2xl p-12 text-center text-slate-400">
              <PackageOpen className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
              <p className="text-xs font-bold text-slate-700">
                Tidak ada SKU Induk ditemukan
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Coba ubah kata kunci pencarian atau filter kategori
              </p>
            </div>
          ) : (
            groupedSkuIndukList.map((group) => {
              const expanded = isExpanded(group.skuInduk);
              const activeColor = colorFilter[group.skuInduk] || "SEMUA";
              const groupImg = group.variants.find((v) => v.gambar)?.gambar || "";
              const displayedVariants = group.variants.filter((v) => {
                if (activeColor !== "SEMUA" && (v.varian || "").toLowerCase() !== activeColor.toLowerCase()) {
                  return false;
                }
                return true;
              });

              return (
                <div
                  key={group.skuInduk}
                  className="bg-white border border-[#cbd5e1] rounded-2xl shadow-xs overflow-hidden transition-all hover:border-[#94a3b8]"
                >
                  {/* Header SKU Induk / Etalase */}
                  <div className="p-3.5 bg-gradient-to-r from-slate-50 via-sky-50/40 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(group.skuInduk)}
                        className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-all cursor-pointer shadow-2xs shrink-0"
                        title={expanded ? "Tutup varian" : "Buka varian"}
                      >
                        {expanded ? (
                          <ChevronDown className="w-4 h-4 text-sky-600 stroke-[2.5]" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </button>

                      {groupImg ? (
                        <img
                          src={groupImg}
                          alt={group.namaProduk}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-xs shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-500 text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0">
                          <Shirt className="w-4 h-4" />
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-white bg-[#0369a1] px-2.5 py-0.5 rounded-md shadow-2xs tracking-wide">
                            {group.skuInduk}
                          </span>
                          <span className="text-[10.5px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                            {group.kategori}
                          </span>
                          <span className="text-[10.5px] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {group.variants.length} Varian Warna
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 text-xs mt-1 flex items-center gap-2">
                          <span>{group.namaProduk}</span>
                          {group.skuBahan && group.skuBahan !== "-" && (
                            <span className="text-[10.5px] text-slate-500 font-mono font-normal">
                              (Bahan: {group.skuBahan})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metrik Finansial & Stok & Tombol Tambah Varian */}
                    <div className="flex items-center gap-3 ml-auto">
                      {/* Varian Warna Tersedia Preview */}
                      {group.colors.length > 0 && (
                        <div className="hidden lg:flex items-center gap-1 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                          <span className="text-[9.5px] font-bold text-slate-400 mr-1">
                            Warna:
                          </span>
                          {group.colors.slice(0, 6).map((c, i) => (
                            <span
                              key={i}
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs inline-block ring-1 ring-white"
                              style={{ backgroundColor: c.hex }}
                              title={c.name}
                            />
                          ))}
                          {group.colors.length > 6 && (
                            <span className="text-[9.5px] font-bold text-slate-500">
                              +{group.colors.length - 6}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Rentang Harga */}
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-medium">
                          Harga Jual
                        </span>
                        <span className="text-xs font-extrabold text-slate-800 font-mono">
                          {group.minHarga === group.maxHarga
                            ? `Rp ${group.minHarga.toLocaleString("id-ID")}`
                            : `Rp ${group.minHarga.toLocaleString("id-ID")} - ${group.maxHarga.toLocaleString("id-ID")}`}
                        </span>
                      </div>

                      {/* Ongkos Potong */}
                      <div className="text-right pl-3 border-l border-slate-200">
                        <span className="text-[10px] text-slate-400 block font-medium">
                          Ongkos Potong
                        </span>
                        <span className="text-xs font-extrabold text-[#0284c7] font-mono">
                          Rp {group.minPotong.toLocaleString("id-ID")}
                        </span>
                      </div>

                      {/* Total Stok SKU Induk */}
                      <div className="text-right pl-3 border-l border-slate-200">
                        <span className="text-[10px] text-slate-400 block font-medium">
                          Total Stok
                        </span>
                        <span
                          className={`text-xs font-black font-mono px-2 py-0.5 rounded-md inline-block ${
                            group.totalStok > 50
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : group.totalStok > 0
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {group.totalStok.toLocaleString("id-ID")} Pcs
                        </span>
                      </div>

                      {/* Tombol Tambah Varian ke SKU Induk Ini */}
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenCreate({
                            skuInduk: group.skuInduk,
                            namaProduk: group.namaProduk,
                            kategori: group.kategori,
                            skuBahan: group.skuBahan,
                          })
                        }
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer ml-1"
                        title="Tambah varian warna/ukuran baru ke SKU Induk ini"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          + Tambah Varian
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Child Variants Area (Pilihan: Kartu Visual Shopee atau Tabel) */}
                  {expanded && (
                    <div className="bg-slate-50/70 border-t border-slate-200">
                      {/* Sub-bar: Filter Warna Chips Cepat */}
                      {group.colors.length > 1 && (
                        <div className="px-4 py-2 bg-white/80 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                          <div className="flex items-center gap-1.5 overflow-x-auto">
                            <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wide mr-1">
                              Filter Warna:
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setColorFilter((p) => ({ ...p, [group.skuInduk]: "SEMUA" }))
                              }
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                                activeColor === "SEMUA"
                                  ? "bg-slate-800 text-white shadow-2xs font-extrabold"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                              }`}
                            >
                              Semua ({group.variants.length})
                            </button>
                            {group.colors.map((c) => {
                              const isSelected = activeColor.toLowerCase() === c.name.toLowerCase();
                              const countInColor = group.variants.filter(
                                (v) => (v.varian || "").toLowerCase() === c.name.toLowerCase()
                              ).length;

                              return (
                                <button
                                  key={c.name}
                                  type="button"
                                  onClick={() =>
                                    setColorFilter((p) => ({ ...p, [group.skuInduk]: c.name }))
                                  }
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                    isSelected
                                      ? "bg-[#0284c7] text-white shadow-2xs font-extrabold"
                                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                                  }`}
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-slate-300 inline-block shadow-2xs ring-1 ring-white"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                  <span>{c.name}</span>
                                  <span
                                    className={`text-[9.5px] font-mono px-1 rounded-full ${
                                      isSelected ? "bg-white/30 text-white" : "bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    {countInColor}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* RENDER VARIAN MODE: KARTU SHOPEE ATAU TABEL */}
                      {variantCardMode === "grid" ? (
                        /* ================= SHOPEE VARIANT CARDS GRID ================= */
                        <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                          {displayedVariants.map((variant, vIdx) => {
                            const smartColor = getSmartColorHex(variant.varian, variant.warnaHex);
                            const catMatch = categories.find((c) => c.nama === variant.kategori);
                            const hargaPotongVal = Number(
                              variant.hargaPotong !== undefined &&
                                variant.hargaPotong !== null &&
                                Number(variant.hargaPotong) > 0
                                ? variant.hargaPotong
                                : catMatch && catMatch.hargaPotong
                                ? catMatch.hargaPotong
                                : HARGA_POTONG_MAP[variant.kategori?.toUpperCase()] || 0
                            );
                            const stokVal = Number(variant.stok || 0);

                            return (
                              <div
                                key={variant.id}
                                className="bg-white rounded-xl p-3 border border-slate-200 hover:border-sky-400 hover:shadow-md transition-all flex flex-col justify-between space-y-2 group relative"
                              >
                                {/* Top: Color Swatch + Name + Size */}
                                <div>
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className="w-5 h-5 rounded-full border border-slate-300 shadow-2xs shrink-0 ring-2 ring-white"
                                        style={{ backgroundColor: smartColor }}
                                        title={variant.varian}
                                      />
                                      <span
                                        className="font-black text-slate-900 text-xs truncate"
                                        title={variant.varian}
                                      >
                                        {variant.varian || "Polos"}
                                      </span>
                                    </div>
                                    <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-extrabold text-[10px] border border-slate-200 shrink-0 font-mono">
                                      {variant.ukuran || "-"}
                                    </span>
                                  </div>

                                  {/* SKU Code */}
                                  <div className="font-mono text-[10.5px] font-bold text-sky-700 bg-sky-50/80 px-2 py-0.5 rounded border border-sky-100 mt-1.5 truncate">
                                    {variant.sku}
                                  </div>
                                </div>

                                {/* Financials & Stock */}
                                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-1 text-xs">
                                  <div className="flex justify-between items-center text-[10.5px]">
                                    <span className="text-slate-400 font-medium">Harga:</span>
                                    <span className="font-mono font-bold text-slate-800">
                                      Rp {Number(variant.harga || 0).toLocaleString("id-ID")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center text-[10.5px]">
                                    <span className="text-slate-400 font-medium">Potong:</span>
                                    <span className="font-mono font-extrabold text-[#0284c7]">
                                      Rp {hargaPotongVal.toLocaleString("id-ID")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center pt-1 border-t border-slate-200 text-[10.5px]">
                                    <span className="text-slate-500 font-medium">Stok:</span>
                                    <span
                                      className={`font-mono font-black px-1.5 py-0.2 rounded text-[10.5px] ${
                                        stokVal > 20
                                          ? "bg-emerald-100 text-emerald-800"
                                          : stokVal > 0
                                          ? "bg-amber-100 text-amber-800"
                                          : "bg-rose-100 text-rose-800"
                                      }`}
                                    >
                                      {stokVal} Pcs
                                    </span>
                                  </div>
                                </div>

                                {/* Status & Actions */}
                                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                                  <span
                                    className={`text-[9.5px] font-bold px-2 py-0.2 rounded-full border ${getBadgeClass(
                                      variant.status
                                    )}`}
                                  >
                                    {variant.status || "Aktif"}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setViewProduct(variant)}
                                      className="w-6 h-6 rounded-md bg-[#0284c7] hover:bg-[#0369a1] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                      title="Lihat Detail"
                                    >
                                      <Eye className="w-3 h-3 text-white" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(variant)}
                                      className="w-6 h-6 rounded-md bg-[#ea580c] hover:bg-[#c2410c] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                      title="Edit Varian"
                                    >
                                      <Edit3 className="w-3 h-3 text-white" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteProductPrompt(variant)}
                                      className="w-6 h-6 rounded-md bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                      title="Hapus Varian"
                                    >
                                      <Trash2 className="w-3 h-3 text-white" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* ================= TABEL FORMAT ================= */
                        <div className="overflow-x-auto bg-white">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-100/90 text-[#475569] font-bold text-[10px] uppercase border-b border-slate-200 divide-x divide-slate-200/60">
                                <th className="py-2 px-3 w-12 text-center">NO</th>
                                <th className="py-2 px-3 w-44">SKU & BAHAN</th>
                                <th className="py-2 px-3">VARIAN & UKURAN</th>
                                <th className="py-2 px-3 text-right w-32">HARGA JUAL</th>
                                <th className="py-2 px-3 text-right w-28 bg-sky-50/50 text-[#0369a1]">
                                  ONGKOS POTONG
                                </th>
                                <th className="py-2 px-3 text-center w-24">STOK</th>
                                <th className="py-2 px-3 text-center w-24">STATUS</th>
                                <th className="py-2 px-3 text-center w-28">AKSI</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70">
                              {displayedVariants.map((variant, vIdx) => {
                                const smartColor = getSmartColorHex(variant.varian, variant.warnaHex);
                                const catMatch = categories.find(
                                  (c) => c.nama === variant.kategori
                                );
                                const hargaPotongVal = Number(
                                  variant.hargaPotong !== undefined &&
                                    variant.hargaPotong !== null &&
                                    Number(variant.hargaPotong) > 0
                                    ? variant.hargaPotong
                                    : catMatch && catMatch.hargaPotong
                                    ? catMatch.hargaPotong
                                    : HARGA_POTONG_MAP[variant.kategori?.toUpperCase()] || 0
                                );

                                return (
                                  <tr
                                    key={variant.id}
                                    className="hover:bg-sky-50/50 transition-colors divide-x divide-slate-200/60 font-medium"
                                  >
                                    <td className="py-2 px-3 text-center text-slate-400 font-mono text-[11px]">
                                      {vIdx + 1}
                                    </td>
                                    <td className="py-2 px-3">
                                      <div className="font-mono font-bold text-[#0284c7] text-xs">
                                        {variant.sku}
                                      </div>
                                      {variant.skuBahan && (
                                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                          Bahan: {variant.skuBahan}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-2 px-3">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0 ring-1 ring-white"
                                          style={{ backgroundColor: smartColor }}
                                        />
                                        <span className="font-semibold text-slate-800 text-xs">
                                          {variant.varian || "-"}
                                        </span>
                                        <span className="ml-1 text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-300">
                                          {variant.ukuran || "-"}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono font-bold text-slate-800 text-xs">
                                      Rp {Number(variant.harga || 0).toLocaleString("id-ID")}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono font-bold text-[#0369a1] text-xs bg-sky-50/30">
                                      Rp {hargaPotongVal.toLocaleString("id-ID")}
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <span
                                        className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded-md inline-block ${
                                          Number(variant.stok || 0) > 10
                                            ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
                                            : Number(variant.stok || 0) > 0
                                            ? "text-amber-700 bg-amber-50 border border-amber-200"
                                            : "text-rose-700 bg-rose-50 border border-rose-200"
                                        }`}
                                      >
                                        {Number(variant.stok || 0)} Pcs
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getBadgeClass(
                                          variant.status
                                        )}`}
                                      >
                                        {variant.status || "Aktif"}
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setViewProduct(variant)}
                                          className="w-6 h-6 rounded-md bg-[#0284c7] hover:bg-[#0369a1] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                          title="Lihat Detail"
                                        >
                                          <Eye className="w-3 h-3 text-white" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEdit(variant)}
                                          className="w-6 h-6 rounded-md bg-[#ea580c] hover:bg-[#c2410c] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                          title="Edit Varian"
                                        >
                                          <Edit3 className="w-3 h-3 text-white" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProductPrompt(variant)}
                                          className="w-6 h-6 rounded-md bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                                          title="Hapus Varian"
                                        >
                                          <Trash2 className="w-3 h-3 text-white" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* 4. TABEL PRODUK CARD (HIGH CONTRAST) */
        <div className="bg-white border-2 border-slate-800 rounded-lg shadow-sm overflow-hidden">
        <div className="w-full overflow-hidden">
          <table className="w-full table-fixed text-left text-xs border-collapse border border-slate-800">
            <thead>
              <tr className="bg-[#2b3a4a] text-white font-bold text-xs tracking-wider uppercase border-b-2 border-slate-800">
                <th className="py-2.5 px-2 text-center w-10 border border-slate-800 text-white font-bold">
                  NO
                </th>
                <th className="py-2.5 px-2.5 w-36 border border-slate-800 text-white font-bold">
                  SKU & BAHAN
                </th>
                <th className="py-2.5 px-2.5 border border-slate-800 text-white font-bold">
                  NAMA PRODUK
                </th>
                <th className="py-2.5 px-2.5 w-36 border border-slate-800 text-white font-bold">
                  VARIAN & UKURAN
                </th>
                <th className="py-2.5 px-2.5 text-center w-32 border border-slate-800 text-white font-bold">
                  HARGA
                </th>
                <th className="py-2.5 px-2 text-center w-28 border border-slate-800 text-white font-bold">
                  POTONG
                </th>
                <th className="py-2.5 px-2 text-center w-20 border border-slate-800 text-white font-bold">
                  STOK
                </th>
                <th className="py-2.5 px-2 text-center w-20 border border-slate-800 text-white font-bold">
                  STATUS
                </th>
                <th className="py-2.5 px-2 text-center w-24 border border-slate-800 text-white font-bold">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-medium text-slate-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-slate-400">
                    <PackageOpen className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                    <p className="text-xs font-semibold">
                      Tidak ada produk ditemukan
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Coba ubah kata kunci pencarian atau filter
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((item, index) => {
                  const globalIndex =
                    (validCurrentPage - 1) * pageSize + index + 1;
                  const catMatch = categories.find(
                    (c) => c.nama === item.kategori,
                  );
                  const hppVal =
                    item.hpp !== undefined &&
                    item.hpp !== null &&
                    Number(item.hpp) > 0
                      ? Number(item.hpp)
                      : Math.round(Number(item.harga || 0) * 0.7);
                  const hargaJualVal = Number(item.harga || 0);
                  const stokVal = Number(item.stok || 0);
                  const hargaPotongVal = Number(
                    item.hargaPotong !== undefined &&
                      item.hargaPotong !== null &&
                      Number(item.hargaPotong) > 0
                      ? item.hargaPotong
                      : catMatch && catMatch.hargaPotong
                        ? catMatch.hargaPotong
                        : HARGA_POTONG_MAP[item.kategori?.toUpperCase()] || 0,
                  );

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#f1f5f9] transition-colors divide-x divide-[#cbd5e1]"
                    >
                      {/* NO */}
                      <td className="py-[2px] px-2 text-center text-[#64748b] font-semibold text-[11px]">
                        {globalIndex}
                      </td>

                      {/* SKU & BAHAN */}
                      <td className="py-[2px] px-2.5">
                        <div className="flex flex-col gap-0.5 items-start">
                          <span className="font-mono text-xs font-bold text-[#0284c7] bg-[#eff6ff] px-2 py-0.5 rounded border border-[#bfdbfe] inline-block">
                            {item.sku}
                          </span>
                          {item.skuInduk && (
                            <span className="font-mono text-[9.5px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 inline-block">
                              Induk: {item.skuInduk}
                            </span>
                          )}
                          <span className="font-mono text-[10.5px] text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200 inline-flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-400" />
                            {item.skuBahan}
                          </span>
                        </div>
                      </td>

                      {/* NAMA PRODUK */}
                      <td className="py-[2px] px-2.5">
                        <div
                          className="font-bold text-[#0f172a] leading-snug text-xs truncate"
                          title={item.namaProduk}
                        >
                          {item.namaProduk}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          Kategori:{" "}
                          <span className="text-slate-600 font-medium">
                            {item.kategori}
                          </span>
                        </div>
                      </td>

                      {/* VARIAN & UKURAN */}
                      <td className="py-[2px] px-2.5">
                        <div className="flex flex-col gap-0.5 items-start">
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-50 text-slate-700 text-[11px] font-medium border border-slate-200 max-w-full truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300"
                              style={{
                                backgroundColor: getSmartColorHex(item.varian, item.warnaHex),
                              }}
                            />
                            <span className="truncate">{item.varian}</span>
                          </div>
                          <div className="text-[10.5px] text-slate-500 font-semibold pl-0.5">
                            Size:{" "}
                            <span className="px-1.5 py-0.2 bg-slate-100 text-slate-800 rounded font-bold border border-slate-200">
                              {Array.isArray(item.ukuran)
                                ? item.ukuran[0]
                                : item.ukuran}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* HARGA (JUAL & HPP) */}
                      <td className="py-[2px] px-2.5">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="text-[10px] text-slate-400 font-semibold">
                              Jual:
                            </span>
                            <span className="font-mono font-bold text-slate-900">
                              Rp {hargaJualVal.toLocaleString("id-ID")}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10.5px]">
                            <span className="text-[10px] text-slate-400">
                              HPP:
                            </span>
                            <span className="font-mono font-medium text-slate-600">
                              Rp {hppVal.toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* ONGKOS POTONG (KOLOM TERPISAH) */}
                      <td className="py-[2px] px-2 text-center bg-sky-50/20">
                        <span className="font-mono font-extrabold text-[11.5px] text-[#0284c7] bg-sky-50 px-2 py-0.5 rounded border border-sky-200 inline-block shadow-2xs">
                          Rp {hargaPotongVal.toLocaleString("id-ID")}
                        </span>
                      </td>

                      {/* STOK GUDANG (KOLOM TERPISAH) */}
                      <td className="py-[2px] px-2 text-center">
                        <span
                          className={`font-mono text-xs font-black px-2 py-0.5 rounded border inline-block shadow-2xs ${
                            stokVal > 20
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : stokVal > 0
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {stokVal.toLocaleString("id-ID")}
                        </span>
                      </td>

                      {/* STATUS */}
                      <td className="py-[2px] px-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getBadgeClass(
                            item.status,
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      {/* AKSI */}
                      <td className="py-[2px] px-2 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setViewProduct(item)}
                            className="w-7 h-7 rounded-lg bg-[#00a8cc] hover:bg-[#0091b3] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                            title="Lihat Detail Produk"
                          >
                            <Eye className="w-3.5 h-3.5 text-white" />
                          </button>

                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="w-7 h-7 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                            title="Edit Produk"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-white" />
                          </button>

                          <button
                            onClick={() => handleDeleteProductPrompt(item)}
                            className="w-7 h-7 rounded-lg bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                            title="Hapus Produk"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-white" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER TABEL DENGAN PAGINATION DINAMIS */}
        <div className="px-3.5 py-2 bg-[#f8fafc] border-t border-[#cbd5e1] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-[#64748b]">
          <div className="flex items-center gap-2">
            <span>
              Menampilkan{" "}
              <strong className="text-[#0f172a]">
                {filteredProducts.length === 0
                  ? 0
                  : (validCurrentPage - 1) * pageSize + 1}{" "}
                -{" "}
                {Math.min(validCurrentPage * pageSize, filteredProducts.length)}
              </strong>{" "}
              dari{" "}
              <strong className="text-[#0f172a]">
                {filteredProducts.length}
              </strong>{" "}
              data produk
            </span>
            <div className="flex items-center gap-1 ml-2">
              <span className="text-[11px] text-slate-400">Tampilkan:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-1.5 py-0.5 text-xs bg-white border border-[#cbd5e1] rounded text-slate-700 font-bold cursor-pointer"
              >
                <option value="15">15</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={validCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                validCurrentPage <= 1
                  ? "border-[#cbd5e1] bg-white text-slate-400 cursor-not-allowed"
                  : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-slate-100 cursor-pointer"
              }`}
            >
              Sebelumnya
            </button>

            {/* Tombol Halaman */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (p) =>
                  p === 1 ||
                  p === totalPages ||
                  Math.abs(p - validCurrentPage) <= 2,
              )
              .map((p, idx, arr) => {
                const prevPage = arr[idx - 1];
                const showEllipsis = prevPage && p - prevPage > 1;

                return (
                  <React.Fragment key={p}>
                    {showEllipsis && (
                      <span className="px-1 text-slate-400">...</span>
                    )}
                    <button
                      onClick={() => setCurrentPage(p)}
                      className={`px-2.5 py-1 rounded border text-xs font-bold transition-colors cursor-pointer ${
                        validCurrentPage === p
                          ? "border-[#0284c7] bg-[#0284c7] text-white shadow-2xs"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-slate-100"
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              disabled={validCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                validCurrentPage >= totalPages
                  ? "border-[#cbd5e1] bg-white text-slate-400 cursor-not-allowed"
                  : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-slate-100 cursor-pointer"
              }`}
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>
      )}

      {/* MODAL IMPORT / UPDATE SKU (EXCEL / CSV + TEMPLATE) */}
      <ImportProdukModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        existingProducts={products}
        onSuccess={async () => {
          try {
            const fresh = await api.getProducts();
            if (Array.isArray(fresh)) setProducts(fresh);
          } catch (_) {}
        }}
      />

      {/* 5. MODAL FORM TAMBAH / EDIT PRODUK */}
      {modalMode && (
        <FormModalProduk
          isOpen={Boolean(modalMode)}
          editingProduct={editingProduct}
          createPreset={createPreset}
          allSkuIndukList={allSkuIndukList}
          categories={categories}
          sizes={sizes}
          bahanList={bahanList}
          onOpenManageSizes={() => setIsManageSizesOpen(true)}
          onClose={() => {
            setModalMode(null);
            setEditingProduct(null);
            setCreatePreset(null);
          }}
          onSave={handleSaveProduct}
        />
      )}

      {/* 5.1 MODAL KELOLA MASTER UKURAN DINAMIS */}
      {isManageSizesOpen && (
        <ManageSizesModal
          sizes={sizes}
          onClose={() => setIsManageSizesOpen(false)}
          onRefreshSizes={loadSizes}
        />
      )}

      {/* 5.2 MODAL DETAIL RINCIAN SKU INDUK (POPUP SHOW / DETAIL) */}
      {detailGroup && (
        <DetailModalSkuInduk
          group={detailGroup}
          categories={categories}
          onClose={() => setDetailGroup(null)}
          onOpenEdit={handleOpenEdit}
          onDeleteProduct={handleDeleteProductPrompt}
          onAddVariant={handleOpenCreate}
          getBadgeClass={getBadgeClass}
        />
      )}

      {/* 6. MODAL LIHAT DETAIL PRODUK */}
      {viewProduct && (
        <DetailModalProduk
          product={viewProduct}
          onClose={() => setViewProduct(null)}
          getBadgeClass={getBadgeClass}
        />
      )}

      {/* 7. MODAL KONFIRMASI HAPUS PRODUK */}
      {deleteProduct && (
        <DeleteModalProduk
          product={deleteProduct}
          onClose={() => setDeleteProduct(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* 8. NOTIFIKASI TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs animate-in slide-in-from-bottom duration-200 border border-slate-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium">{toast}</span>
        </div>
      )}
    </div>
  );
}

// Sub-komponen Modal Detail Rincian Varian per SKU Induk (High Contrast Data Master Style)
function DetailModalSkuInduk({
  group,
  categories = [],
  onClose,
  onOpenEdit,
  onDeleteProduct,
  onAddVariant,
  getBadgeClass,
}) {
  if (!group) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full overflow-hidden border border-[#cbd5e1] flex flex-col max-h-[90vh]">
        {/* Header Modal - styled like Data Master Kategori */}
        <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
              <Shirt className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-white text-[#0284c7] px-2 py-0.5 rounded shadow-2xs">
                  {group.skuInduk}
                </span>
                <h3 className="font-bold text-sm text-white">
                  {group.namaProduk}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/20 text-white">
                  {group.kategori}
                </span>
              </div>
              <p className="text-[11px] text-white/90 mt-0.5">
                Bahan: <span className="font-mono font-semibold">{group.skuBahan || "-"}</span> • Total Varian: <span className="font-bold">{group.variants.length} SKU Berbeda</span> • Total Stok: <span className="font-mono font-bold">{group.totalStok.toLocaleString("id-ID")} Pcs</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddVariant({
                  skuInduk: group.skuInduk,
                  namaProduk: group.namaProduk,
                  kategori: group.kategori,
                  skuBahan: group.skuBahan,
                });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-[#0284c7] rounded-md text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#0284c7]" />
              <span>+ Tambah Varian</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Modal - High Contrast Table matching Kategori.jsx */}
        <div className="p-3 overflow-y-auto space-y-3">
          <div className="bg-white border-2 border-slate-800 rounded-lg shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse border border-slate-800">
                <thead>
                  <tr className="bg-[#2b3a4a] text-white font-bold text-xs tracking-wider uppercase border-b-2 border-slate-800">
                    <th className="py-2.5 px-2.5 text-center w-12 border border-slate-800 text-white font-bold">NO</th>
                    <th className="py-2.5 px-2.5 w-48 border border-slate-800 text-white font-bold">KODE SKU VARIAN</th>
                    <th className="py-2.5 px-2.5 border border-slate-800 text-white font-bold">VARIAN & WARNA</th>
                    <th className="py-2.5 px-2.5 text-center w-24 border border-slate-800 text-white font-bold">UKURAN</th>
                    <th className="py-2.5 px-2.5 text-right w-32 border border-slate-800 text-white font-bold">HARGA JUAL</th>
                    <th className="py-2.5 px-2.5 text-right w-28 border border-slate-800 text-white font-bold">
                      ONGKOS POTONG
                    </th>
                    <th className="py-2.5 px-2.5 text-center w-24 border border-slate-800 text-white font-bold">STOK</th>
                    <th className="py-2.5 px-2.5 text-center w-24 border border-slate-800 text-white font-bold">STATUS</th>
                    <th className="py-2.5 px-2.5 text-center w-24 border border-slate-800 text-white font-bold">AKSI</th>
                  </tr>
                </thead>
                <tbody className="font-medium text-slate-800 divide-y divide-slate-800">
                  {group.variants.map((v, idx) => {
                    const smartColor = getSmartColorHex(v.varian, v.warnaHex);
                    const catMatch = categories.find((c) => c.nama === v.kategori);
                    const hargaPotongVal = Number(
                      v.hargaPotong !== undefined && v.hargaPotong !== null && Number(v.hargaPotong) > 0
                        ? v.hargaPotong
                        : catMatch && catMatch.hargaPotong
                        ? catMatch.hargaPotong
                        : HARGA_POTONG_MAP[v.kategori?.toUpperCase()] || 0
                    );
                    return (
                      <tr key={v.id} className="hover:bg-slate-50 transition-colors border-b border-slate-800">
                        <td className="py-2 px-2 text-center text-slate-700 font-bold text-xs border border-slate-800">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-800">
                          <span className="font-mono font-bold text-xs text-[#0284c7]">
                            {v.sku}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 border border-slate-800">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0 ring-1 ring-white"
                              style={{ backgroundColor: smartColor }}
                              title={v.varian}
                            />
                            <span className="font-bold text-slate-900 text-xs">
                              {v.varian || "Polos"}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono font-bold text-xs border border-slate-800">
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-800 border border-slate-300 font-mono text-xs">
                            {v.ukuran || "-"}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 text-xs border border-slate-800">
                          Rp {Number(v.harga || 0).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 text-xs border border-slate-800">
                          Rp {hargaPotongVal.toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 px-2.5 text-center border border-slate-800">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-xs font-bold border ${
                              Number(v.stok || 0) > 10
                                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                : Number(v.stok || 0) > 0
                                ? "bg-amber-100 text-amber-800 border-amber-300"
                                : "bg-rose-100 text-rose-800 border-rose-300"
                            }`}
                          >
                            {Number(v.stok || 0)} Pcs
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-center border border-slate-800">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-bold border ${getBadgeClass(
                              v.status
                            )}`}
                          >
                            {v.status || "Aktif"}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-center border border-slate-800">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenEdit(v);
                              }}
                              className="p-1 rounded text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                              title="Edit Varian"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onDeleteProduct(v);
                              }}
                              className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Hapus Varian"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-[#cbd5e1] flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>
            Menampilkan <strong>{group.variants.length}</strong> varian SKU berbeda untuk{" "}
            <strong>{group.skuInduk}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-xs font-bold transition-all cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// Sub-komponen Modal Form Fullscreen & Simple Menarik
function FormModalProduk({
  isOpen,
  editingProduct,
  createPreset,
  allSkuIndukList = [],
  onClose,
  onSave,
  categories = [],
  sizes = [],
  bahanList = [],
  onOpenManageSizes,
}) {
  const [formData, setFormData] = useState({
    skuInduk:
      editingProduct?.skuInduk ||
      createPreset?.skuInduk ||
      editingProduct?.kategori ||
      createPreset?.kategori ||
      categories[0]?.nama ||
      "",
    sku: editingProduct?.sku || `PRD-${Math.floor(100 + Math.random() * 900)}`,
    skuBahan:
      (editingProduct?.skuBahan && editingProduct.skuBahan !== "-")
        ? editingProduct.skuBahan
        : (createPreset?.skuBahan && createPreset.skuBahan !== "-")
        ? createPreset.skuBahan
        : (bahanList[0]?.kodeBahan || "BHN-CT30S-BLK"),
    namaProduk:
      editingProduct?.namaProduk ||
      createPreset?.namaProduk ||
      "",
    kategori:
      editingProduct?.kategori ||
      createPreset?.kategori ||
      categories[0]?.nama ||
      "Kaos / T-Shirt",
    varian: editingProduct?.varian || "Hitam Solid",
    warnaHex: editingProduct?.warnaHex || "#111827",
    ukuran:
      typeof editingProduct?.ukuran === "string"
        ? editingProduct.ukuran
        : editingProduct?.ukuran?.[0] || "L",
    status: editingProduct?.status || "Aktif",
    harga: editingProduct?.harga || 0,
    hpp:
      editingProduct?.hpp !== undefined && editingProduct?.hpp !== null
        ? editingProduct.hpp
        : 0,
    hargaPotong:
      editingProduct?.hargaPotong !== undefined &&
      editingProduct?.hargaPotong !== null &&
      Number(editingProduct.hargaPotong) > 0
        ? editingProduct.hargaPotong
        : categories.find(
            (c) =>
              c.nama ===
              (editingProduct?.kategori ||
                createPreset?.kategori ||
                categories[0]?.nama),
          )?.hargaPotong ||
          HARGA_POTONG_MAP[
            (
              editingProduct?.kategori ||
              createPreset?.kategori ||
              categories[0]?.nama
            )?.toUpperCase()
          ] ||
          0,
    stok: editingProduct?.stok || 0,
    minStok: editingProduct?.minStok || 0,
    gambar: editingProduct?.gambar || createPreset?.gambar || "",
    applyGambarToInduk: false,
  });

  const [uploadingImg, setUploadingImg] = useState(false);
  const fileImgRef = useRef(null);

  if (!isOpen) return null;

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setFormData((prev) => ({ ...prev, gambar: dataUrl }));
    } catch (err) {
      Swal.fire("Gagal Upload Gambar", err.message || "File gambar tidak valid.", "error");
    } finally {
      setUploadingImg(false);
    }
  };

  const quickColors = [
    { name: "Hitam", hex: "#111827" },
    { name: "Putih", hex: "#ffffff" },
    { name: "Navy", hex: "#1e3a8a" },
    { name: "Sage", hex: "#84a98c" },
    { name: "Maroon", hex: "#7f1d1d" },
    { name: "Khaki", hex: "#a3825a" },
    { name: "Army", hex: "#365314" },
    { name: "Abu", hex: "#64748b" },
  ];

  const handleSelectSize = (sz) => {
    setFormData((prev) => ({
      ...prev,
      ukuran: sz,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.sku || !formData.namaProduk) {
      alert("SKU dan Nama Produk wajib diisi!");
      return;
    }
    const finalSkuInduk = (
      formData.skuInduk ||
      formData.kategori ||
      formData.namaProduk ||
      ""
    ).trim();
    onSave({
      ...formData,
      skuInduk: finalSkuInduk,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-black/60 backdrop-blur-2xs animate-fade-in font-sans">
      <div className="bg-[#f8fafc] border border-slate-300 rounded-xl shadow-2xl flex flex-col w-full h-[96vh] max-w-[1300px] overflow-hidden text-slate-800">
        {/* ================================================================= */}
        {/* TOP BAR / BANNER HEADER (COMPACT DARK BLUE THEME) */}
        {/* ================================================================= */}
        <div className="h-9 px-3.5 bg-[#0b1b36] text-white flex items-center justify-between shrink-0 select-none border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <h2 className="text-xs font-bold text-white tracking-wide truncate">
              {editingProduct
                ? "Edit Data Master Produk"
                : "Tambah Data Master Produk Baru"}
            </h2>
            <span className="hidden md:inline-block text-[11px] text-slate-400 truncate">
              • Kelola spesifikasi SKU Induk, etalase model, bahan kain, varian warna dan ukuran
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-5 h-5 rounded hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Tutup (Batal)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ================================================================= */}
        {/* SCROLLABLE FORM BODY (2-COLUMN SIMPLE & ATTRACTIVE) */}
        {/* ================================================================= */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 flex flex-col min-h-0 overflow-y-auto p-3 sm:p-3.5 space-y-3 bg-[#f1f5f9]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* =============================================================== */}
            {/* KOLOM KIRI: IDENTITAS PRODUK & SKU */}
            {/* =============================================================== */}
            <div className="bg-white border border-[#bfdbfe] rounded-lg p-3 shadow-2xs space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369a1] uppercase tracking-wide border-b border-slate-100 pb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                <span>1. IDENTITAS & SKU PRODUK</span>
              </div>

              {/* SKU Induk / Etalase Model */}
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    SKU Induk / Etalase Model <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[9.5px] font-bold text-[#0369a1] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200">
                    Etalase Model (Shopee)
                  </span>
                </div>
                <input
                  type="text"
                  list="sku-induk-list-modal"
                  required
                  value={formData.skuInduk}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setFormData((prev) => ({
                      ...prev,
                      skuInduk: val,
                      namaProduk: prev.namaProduk ? prev.namaProduk : val,
                    }));
                  }}
                  placeholder="misal: SAMIRA, KAOS-COMBED30S, GAMIS-RAYON"
                  className="w-full h-7 px-2 text-xs font-mono font-bold bg-amber-50/70 border border-amber-300 rounded text-amber-950 focus:outline-none focus:border-amber-500 shadow-2xs"
                />
                <datalist id="sku-induk-list-modal">
                  {allSkuIndukList.map((induk) => (
                    <option key={induk} value={induk} />
                  ))}
                </datalist>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Semua varian warna & ukuran dengan SKU Induk sama dikelompokkan ke 1 etalase model.
                </span>
              </div>

              {/* Grid SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    SKU Produk (Varian) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="misal: SAM-KHAK-S"
                    className="w-full h-7 px-2 text-xs font-mono font-bold bg-[#eff6ff] border border-[#bfdbfe] rounded text-[#0369a1] focus:outline-none focus:border-[#0284c7]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[11px] font-bold text-slate-700">
                      SKU Bahan Kain <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      Dari Bahan Baku
                    </span>
                  </div>
                  <select
                    required
                    value={formData.skuBahan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        skuBahan: e.target.value,
                      })
                    }
                    className="w-full h-7 px-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7] cursor-pointer"
                  >
                    <option value="">-- Pilih dari Bahan Baku --</option>
                    {bahanList && bahanList.length > 0 ? (
                      bahanList.map((b) => (
                        <option key={b.id || b.kodeBahan} value={b.kodeBahan}>
                          {b.kodeBahan} - {b.namaBahan} (Stok: {b.stok || 0} {b.satuan || ''})
                        </option>
                      ))
                    ) : (
                      BAHAN_OPTIONS.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.code} - {b.name}
                        </option>
                      ))
                    )}
                    {formData.skuBahan &&
                      formData.skuBahan !== '-' &&
                      !bahanList?.some((b) => b.kodeBahan === formData.skuBahan) && (
                        <option value={formData.skuBahan}>{formData.skuBahan} (Custom)</option>
                      )}
                  </select>
                </div>
              </div>

              {/* Nama Produk */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                  Nama Produk <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.namaProduk}
                  onChange={(e) =>
                    setFormData({ ...formData, namaProduk: e.target.value })
                  }
                  placeholder="misal: Kaos Polos Cotton Combed 30s Premium"
                  className="w-full h-7 px-2 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7]"
                />
              </div>

              {/* Kategori & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Kategori Produk
                  </label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => {
                      const selectedCat = e.target.value;
                      const catObj = categories.find(
                        (c) => c.nama === selectedCat,
                      );
                      setFormData({
                        ...formData,
                        kategori: selectedCat,
                        hargaPotong: Number(catObj?.hargaPotong || formData.hargaPotong || 0),
                      });
                    }}
                    className="w-full h-7 px-2 text-xs font-medium bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0284c7] cursor-pointer text-slate-800"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id || cat.nama} value={cat.nama}>
                        {cat.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Status Produksi / Stok
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full h-7 px-2 text-xs font-bold bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0284c7] cursor-pointer text-slate-800"
                  >
                    {PRODUCT_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Harga Potong, HPP, Harga Jual, Stok & Minimal Stok */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Harga Potong / Pcs (@Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2 top-1 text-[11px] font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={formData.hargaPotong}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          hargaPotong: Number(e.target.value),
                        })
                      }
                      className="w-full h-7 pl-8 pr-2 text-xs font-mono font-bold bg-sky-50 border border-sky-300 rounded text-sky-900 focus:outline-none focus:border-[#0284c7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Harga HPP / Modal (@Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2 top-1 text-[11px] font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={formData.hpp}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          hpp: Number(e.target.value),
                        })
                      }
                      className="w-full h-7 pl-8 pr-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Harga Jual Standar (@Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2 top-1 text-[11px] font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={formData.harga}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          harga: Number(e.target.value),
                        })
                      }
                      className="w-full h-7 pl-8 pr-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Stok Gudang (Pcs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stok}
                    onChange={(e) =>
                      setFormData({ ...formData, stok: Number(e.target.value) })
                    }
                    className="w-full h-7 px-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-amber-800 mb-0.5">
                    Minimal Stok (Pcs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.minStok}
                    onChange={(e) =>
                      setFormData({ ...formData, minStok: Number(e.target.value) })
                    }
                    placeholder="0"
                    className="w-full h-7 px-2 text-xs font-mono font-bold bg-amber-50/70 border border-amber-300 rounded text-amber-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* =============================================================== */}
            {/* KOLOM KANAN: VARIAN WARNA, UKURAN & LIVE CARD PREVIEW */}
            {/* =============================================================== */}
            <div className="space-y-3">
              {/* Card Varian & Ukuran */}
              <div className="bg-white border border-[#bfdbfe] rounded-lg p-3 shadow-2xs space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369a1] uppercase tracking-wide border-b border-slate-100 pb-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                  <span>2. VARIAN WARNA & PILIHAN UKURAN</span>
                </div>

                {/* Varian Warna & Picker */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Varian Warna / Motif
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.varian}
                      onChange={(e) =>
                        setFormData({ ...formData, varian: e.target.value })
                      }
                      placeholder="misal: Hitam Solid, Navy Blue, Sage"
                      className="w-full h-7 px-2 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#0284c7]"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="color"
                        value={formData.warnaHex}
                        onChange={(e) =>
                          setFormData({ ...formData, warnaHex: e.target.value })
                        }
                        className="w-7 h-7 rounded border border-slate-300 p-0.5 bg-white cursor-pointer"
                        title="Pilih Warna Hex"
                      />
                    </div>
                  </div>

                  {/* Quick Color Swatches */}
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Pintas warna:
                    </span>
                    {quickColors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            varian:
                              prev.varian && prev.varian !== "Hitam Solid"
                                ? prev.varian
                                : c.name,
                            warnaHex: c.hex,
                          }))
                        }
                        className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs cursor-pointer hover:scale-110 transition-transform"
                        style={{ backgroundColor: c.hex }}
                        title={`${c.name} (${c.hex})`}
                      />
                    ))}
                  </div>
                </div>

                {/* Pilihan Ukuran Dinamis (Master Database) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      <span>Pilihan Ukuran Utama (Klik Size):</span>
                    </label>
                    <button
                      type="button"
                      onClick={onOpenManageSizes}
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0284c7] hover:text-[#0369a1] bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-2xs"
                      title="Tambah, edit atau hapus ukuran di master"
                    >
                      <Plus className="w-3 h-3 stroke-[3]" />
                      <span>Kelola Ukuran</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto pr-1 p-1.5 bg-slate-50/80 rounded-lg border border-slate-200">
                    {(sizes && sizes.length > 0
                      ? sizes.map((s) => s.nama || s)
                      : ['S', 'M', 'L', 'XL', 'XXL', '3XL', 'All Size']
                    ).map((sz) => {
                      const isSelected = formData.ukuran === sz;
                      return (
                        <button
                          type="button"
                          key={sz}
                          onClick={() => handleSelectSize(sz)}
                          className={`px-2.5 h-6 rounded text-[11px] font-bold transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#0284c7] text-white shadow-xs"
                              : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Card Upload Foto / Gambar Produk */}
              <div className="bg-white border border-[#bfdbfe] rounded-lg p-3 shadow-2xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369a1] uppercase tracking-wide">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                    <span>3. FOTO / GAMBAR PRODUK</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    JPG / PNG / WebP (Otomatis dikompres)
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {formData.gambar ? (
                    <img
                      src={formData.gambar}
                      alt={formData.namaProduk || "Preview"}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-300 bg-slate-50 shrink-0 shadow-2xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon className="w-5 h-5" />
                      <span className="text-[9px] mt-0.5 font-semibold">Kosong</span>
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={uploadingImg}
                        onClick={() => fileImgRef.current?.click()}
                        className="px-3 h-7 rounded bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingImg
                            ? "Memproses..."
                            : formData.gambar
                              ? "Ganti Foto"
                              : "Upload Foto"}
                        </span>
                      </button>

                      {formData.gambar && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              gambar: "",
                              applyGambarToInduk: false,
                            }))
                          }
                          className="px-2.5 h-7 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      )}

                      <input
                        ref={fileImgRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </div>

                    {formData.gambar ? (
                      <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-600 font-semibold cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.applyGambarToInduk)}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              applyGambarToInduk: e.target.checked,
                            }))
                          }
                          className="rounded cursor-pointer"
                        />
                        <span>Terapkan ke semua varian 1 SKU Induk (yang belum ada foto)</span>
                      </label>
                    ) : (
                      <p className="text-[10.5px] text-slate-400">
                        Gambar ini tampil di katalog &amp; detail permintaan di Mobile.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* LIVE PRODUCT PREVIEW CARD (MENARIK & VISUAL REALTIME) */}
              <div className="bg-gradient-to-br from-[#0c1a30] to-[#1e293b] rounded-lg p-3 text-white border border-slate-700 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-700/80 pb-1.5">
                  <div className="flex items-center gap-1.5 text-cyan-300">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Live Preview Kartu Produk</span>
                  </div>
                  <span className="px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-800 text-cyan-300 font-mono text-[9.5px]">
                    {formData.sku || "PRD-XXX"}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {formData.gambar ? (
                    <img
                      src={formData.gambar}
                      alt={formData.namaProduk || "Produk"}
                      className="w-12 h-12 rounded-lg shrink-0 object-cover border-2 border-white/40 shadow-xs bg-white"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-lg shrink-0 border-2 border-white/30 shadow-xs flex items-center justify-center text-white font-extrabold text-xs"
                      style={{ backgroundColor: formData.warnaHex || "#111827" }}
                    >
                      <Shirt className="w-5 h-5 drop-shadow-sm opacity-90" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-extrabold text-white truncate leading-tight">
                      {formData.namaProduk || "Nama Produk Belum Diisi"}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[10.5px]">
                      <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-slate-300 font-medium">
                        {formData.kategori}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-sky-900/60 border border-sky-700 text-sky-200 font-bold">
                        Varian: {formData.varian || "Polos"}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-800 text-emerald-300 font-bold">
                        Size: {formData.ukuran}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400 font-medium">
                      Harga / Pcs
                    </div>
                    <div className="font-mono font-bold text-xs text-emerald-400">
                      Rp {Number(formData.harga || 0).toLocaleString("id-ID")}
                    </div>
                    <div className="text-[9.5px] text-slate-400">
                      Stok:{" "}
                      <strong className="text-white">
                        {formData.stok || 0}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* BOTTOM BAR (SUMMARY & ACTION BUTTONS) */}
          {/* ================================================================= */}
          <div className="mt-auto pt-2 bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
            <div className="text-[11.5px] text-slate-500 font-medium">
              Mode:{" "}
              <strong className="text-slate-800">
                {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
              </strong>{" "}
              • SKU:{" "}
              <strong className="font-mono text-[#0284c7]">
                {formData.sku}
              </strong>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 h-7 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 h-7 text-xs font-bold text-white bg-[#0284c7] hover:bg-[#0369a1] rounded shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {editingProduct ? "Simpan Perubahan" : "Simpan Produk"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// Sub-komponen Modal Detail Produk (Modern Emerald Konveksi Glassmorphism)
function DetailModalProduk({ product, onClose, getBadgeClass }) {
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  // Auto detect warna swatch hex jika belum terisi
  const getColorHex = (varian, defaultHex) => {
    if (defaultHex && defaultHex !== "#64748b" && defaultHex !== "")
      return defaultHex;
    const v = (varian || "").toLowerCase();
    if (v.includes("hitam")) return "#18181b";
    if (v.includes("putih") || v.includes("bw")) return "#ffffff";
    if (v.includes("burgundy")) return "#701a35";
    if (v.includes("maroon")) return "#881337";
    if (v.includes("navy")) return "#1e3a8a";
    if (v.includes("emerald") || v.includes("jotol")) return "#065f46";
    if (v.includes("khaki") || v.includes("sand")) return "#d4b996";
    if (v.includes("tanah") || v.includes("choco")) return "#78350f";
    if (v.includes("milo") || v.includes("cookies")) return "#92400e";
    if (v.includes("denim") || v.includes("jeans")) return "#2563eb";
    if (v.includes("dove") || v.includes("taupe")) return "#a8a29e";
    if (v.includes("dusty") || v.includes("pink") || v.includes("baby"))
      return "#ec4899";
    if (v.includes("wood") || v.includes("walnut") || v.includes("mahogany"))
      return "#543310";
    if (v.includes("machito") || v.includes("caramel")) return "#b45309";
    if (v.includes("grey") || v.includes("darkgrey") || v.includes("charcoal"))
      return "#475569";
    if (v.includes("lavender") || v.includes("mauve")) return "#9333ea";
    if (v.includes("peach") || v.includes("biskuit")) return "#f97316";
    return defaultHex || "#0284c7";
  };

  const swatchColor = getColorHex(product.varian, product.warnaHex);
  const hargaPotong = Number(product.hargaPotong || product.harga_potong || 0);
  const hargaJual = Number(product.harga || 0);
  const hppVal = Number(product.hpp || 0);
  const stokVal = Number(product.stok || 0);

  const handleCopySku = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(product.sku);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm text-xs animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-emerald-100 overflow-hidden relative">
        {/* 1. HEADER MEWAH GRADASI EMERALD */}
        <div className="relative bg-gradient-to-br from-[#064e3b] via-[#046a52] to-[#0f766e] text-white px-6 pt-5 pb-6 overflow-hidden">
          {/* Subtle background glow circle */}
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-emerald-400/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-teal-400/20 rounded-full blur-xl pointer-events-none" />

          <div className="flex items-start justify-between relative z-10">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-bold text-emerald-100 mb-2">
                <Shirt className="w-3 h-3 text-emerald-300" />
                <span>SPESIFIKASI MASTER PRODUK</span>
              </div>
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-300" />
                <h3 className="font-mono font-black text-lg tracking-wider text-white drop-shadow-xs">
                  {product.sku}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 active:scale-90 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20 shadow-xs"
              title="Tutup Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. BODY KONTEN */}
        <div className="p-6 space-y-4 -mt-3 relative z-10 bg-white rounded-t-3xl shadow-sm max-h-[75vh] overflow-y-auto">
          {product.gambar && (
            <div className="w-full rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden">
              <img
                src={product.gambar}
                alt={product.namaProduk}
                className="w-full max-h-56 object-contain mx-auto"
              />
            </div>
          )}

          {/* Identitas Produk & Kategori */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              {product.gambar ? (
                <img
                  src={product.gambar}
                  alt={product.namaProduk}
                  className="w-14 h-14 rounded-2xl object-cover shadow-md border-2 border-white shrink-0 bg-slate-100"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-md border-2 border-white shrink-0 relative overflow-hidden"
                  style={{ backgroundColor: swatchColor }}
                >
                  <Shirt
                    className="w-7 h-7"
                    style={{
                      color: swatchColor === "#ffffff" ? "#0f172a" : "#ffffff",
                      filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
                    }}
                  />
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className="text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded-md bg-[#0369a1] text-white font-mono shadow-2xs">
                    SKU Induk: {product.skuInduk || product.kategori || product.namaProduk}
                  </span>
                  <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 inline-block">
                    Kategori {product.kategori}
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 leading-tight">
                  {product.namaProduk}
                </h2>
                <p className="text-slate-400 font-medium text-[11px] mt-0.5">
                  Varian: {product.varian} • Ukuran: {product.ukuran}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] font-bold text-slate-400 block mb-1">
                STATUS
              </span>
              <span
                className={`font-bold text-xs px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 shadow-2xs ${
                  product.status === "Aktif"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-300"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    product.status === "Aktif"
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-slate-400"
                  }`}
                />
                {product.status || "Aktif"}
              </span>
            </div>
          </div>

          {/* Varian Warna & Ukuran */}
          <div className="grid grid-cols-2 gap-3">
            {/* Box Warna */}
            <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-xl shadow-xs border-2 border-white shrink-0"
                style={{ backgroundColor: swatchColor }}
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Warna Varian
                </span>
                <span className="font-extrabold text-slate-800 text-xs truncate block mt-0.5">
                  {product.varian || "-"}
                </span>
              </div>
            </div>

            {/* Box Ukuran */}
            <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                SZ
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Ukuran SKU
                </span>
                <span className="font-extrabold text-teal-900 text-xs truncate block mt-0.5">
                  {Array.isArray(product.ukuran)
                    ? product.ukuran.join(", ")
                    : product.ukuran || "-"}
                </span>
              </div>
            </div>
          </div>

          {/* 4 KARTU METRIK FINANSIAL & STOK (ELEGAN & JELAS) */}
          <div>
            <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">
              Tarif Biaya & Stok Fisik
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* 1. Tarif Ongkos Potong */}
              <div className="p-3 rounded-2xl bg-gradient-to-b from-sky-50 to-blue-50/50 border border-sky-200/80 text-center shadow-xs">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-sky-700 mb-1">
                  <span>Ongkos Potong</span>
                </div>
                <div className="font-mono font-black text-sm text-sky-950">
                  Rp {hargaPotong.toLocaleString("id-ID")}
                </div>
                <span className="text-[9.5px] text-sky-600/80 font-medium">
                  Per Pcs
                </span>
              </div>

              {/* 2. Estimasi HPP */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-center shadow-xs">
                <div className="text-[10px] font-bold text-slate-500 mb-1">
                  HPP Produk
                </div>
                <div className="font-mono font-extrabold text-sm text-slate-800">
                  Rp {hppVal.toLocaleString("id-ID")}
                </div>
                <span className="text-[9.5px] text-slate-400 font-medium">
                  Modal Pokok
                </span>
              </div>

              {/* 3. Harga Jual Pasar */}
              <div className="p-3 rounded-2xl bg-gradient-to-b from-purple-50 to-indigo-50/50 border border-purple-200/80 text-center shadow-xs">
                <div className="text-[10px] font-bold text-purple-700 mb-1">
                  Harga Jual
                </div>
                <div className="font-mono font-black text-sm text-purple-950">
                  Rp {hargaJual.toLocaleString("id-ID")}
                </div>
                <span className="text-[9.5px] text-purple-600/80 font-medium">
                  Harga Konsumen
                </span>
              </div>

              {/* 4. Stok Fisik Gudang */}
              <div
                className={`p-3 rounded-2xl border text-center shadow-xs ${
                  stokVal > 0
                    ? "bg-gradient-to-b from-emerald-50 to-teal-50/50 border-emerald-200/80 text-emerald-950"
                    : "bg-rose-50/60 border-rose-200/80 text-rose-950"
                }`}
              >
                <div
                  className={`text-[10px] font-bold mb-1 ${
                    stokVal > 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  Stok Gudang
                </div>
                <div className="font-mono font-black text-sm">
                  {stokVal.toLocaleString("id-ID")}{" "}
                  <span className="text-[10px] font-normal">Pcs</span>
                </div>
                <span
                  className={`text-[9.5px] font-semibold ${
                    stokVal > 0 ? "text-emerald-600" : "text-rose-500"
                  }`}
                >
                  {stokVal > 0 ? "Tersedia" : "Stok Kosong"}
                </span>
              </div>
            </div>
          </div>

          {/* Informasi Bahan Baku Kain */}
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center shadow-2xs">
                <Layers className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Material & Bahan Baku
                </span>
                <span className="font-mono font-bold text-slate-800 text-xs">
                  {product.skuBahan || "Belum Dipetakan"}
                </span>
              </div>
            </div>
            <span className="text-[10.5px] font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
              Kain Utama
            </span>
          </div>
        </div>

        {/* 3. FOOTER AKSI */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={handleCopySku}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                <span className="text-emerald-700 font-black">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Salin SKU</span>
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="px-6 py-2 bg-gradient-to-r from-[#064e3b] to-[#047857] hover:from-[#054338] hover:to-[#03694f] active:scale-95 text-white font-extrabold rounded-xl shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}

// Sub-komponen Modal Hapus
function DeleteModalProduk({ product, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs text-xs">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-slate-200 p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h4 className="text-base font-bold text-slate-800">
          Hapus Data Produk?
        </h4>
        <p className="text-slate-500 mt-1 mb-4 leading-relaxed">
          Apakah Anda yakin ingin menghapus{" "}
          <span className="font-bold text-slate-700">{product.namaProduk}</span>{" "}
          ({product.sku})?
        </p>

        <div className="flex items-center justify-center gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
          >
            Batal
          </button>
          <button
            onClick={() => onConfirm(product.id)}
            className="flex-1 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// Sub-komponen Modal Kelola Ukuran Dinamis (Tambah, Edit, Hapus)
function ManageSizesModal({ sizes = [], onClose, onRefreshSizes }) {
  const [newSizeName, setNewSizeName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleAddSize = async (e) => {
    e.preventDefault();
    if (!newSizeName.trim()) return;
    setLoading(true);
    setErrorMsg("");
    try {
      await api.createSize({ nama: newSizeName.trim() });
      setNewSizeName("");
      await onRefreshSizes();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menambah ukuran");
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (size) => {
    setEditingId(size.id);
    setEditingName(size.nama);
    setErrorMsg("");
  };

  const handleSaveEdit = async (id) => {
    if (!editingName.trim()) return;
    setLoading(true);
    setErrorMsg("");
    try {
      await api.updateSize(id, { nama: editingName.trim() });
      setEditingId(null);
      await onRefreshSizes();
    } catch (err) {
      setErrorMsg(err.message || "Gagal mengubah ukuran");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, nama) => {
    if (!confirm(`Hapus ukuran "${nama}" dari daftar master?`)) return;
    setLoading(true);
    setErrorMsg("");
    try {
      await api.deleteSize(id);
      await onRefreshSizes();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menghapus ukuran");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs text-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Modal */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#064e3b] to-[#047857] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-emerald-200 border border-white/20">
              <Tag className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold tracking-wide">
                Kelola Master Ukuran Produk
              </h3>
              <p className="text-[10.5px] text-emerald-100/80">
                Tambah, ubah nama, dan hapus pilihan ukuran secara dinamis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 active:scale-90 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Form Tambah Ukuran */}
          <form
            onSubmit={handleAddSize}
            className="bg-slate-50 p-3 rounded-2xl border border-slate-200"
          >
            <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
              + Tambah Ukuran Baru
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSizeName}
                onChange={(e) => setNewSizeName(e.target.value)}
                placeholder="misal: JUMBO XXL, SETELAN M, OVERSIZE..."
                className="flex-1 h-8 px-3 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 uppercase"
              />
              <button
                type="submit"
                disabled={loading || !newSizeName.trim()}
                className="px-4 h-8 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Tambah</span>
              </button>
            </div>
            {errorMsg && (
              <p className="text-[11px] font-bold text-rose-600 mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </form>

          {/* List Ukuran Terdaftar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                Daftar Ukuran Aktif ({sizes.length} Ukuran)
              </span>
              <span className="text-[10px] text-slate-400 italic">
                Klik tombol edit atau hapus di samping ukuran
              </span>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white max-h-72 overflow-y-auto">
              {sizes.length === 0 ? (
                <div className="p-6 text-center text-slate-400">
                  <PackageOpen className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                  <p className="font-semibold text-xs">
                    Belum ada ukuran tersimpan
                  </p>
                </div>
              ) : (
                sizes.map((s) => {
                  const isEditingThis = editingId === s.id;
                  return (
                    <div
                      key={s.id}
                      className="px-3.5 py-2 flex items-center justify-between hover:bg-slate-50/80 transition-colors gap-2"
                    >
                      {isEditingThis ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="flex-1 h-7 px-2 border border-emerald-500 rounded-lg text-xs font-bold uppercase focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(s.id)}
                            className="px-2.5 h-7 bg-emerald-600 text-white rounded-lg font-bold text-[10.5px] hover:bg-emerald-700 cursor-pointer"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 h-7 bg-slate-200 text-slate-700 rounded-lg font-bold text-[10.5px] hover:bg-slate-300 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-900 font-black text-xs tracking-wide">
                              {s.nama}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(s)}
                              className="w-7 h-7 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 flex items-center justify-center transition-colors cursor-pointer"
                              title="Ubah Nama Ukuran"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(s.id, s.nama)}
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                              title="Hapus Ukuran"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl cursor-pointer shadow-xs active:scale-95"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
