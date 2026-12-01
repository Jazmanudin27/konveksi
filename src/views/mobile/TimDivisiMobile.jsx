import React, { useState, useEffect, useMemo } from 'react';
import {
  Scissors,
  ShieldCheck,
  PackageCheck,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Phone,
  User,
  Lock,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../services/api';
import { Swal } from '../../utils/swal';

const TYPE_CONFIG = {
  cutting: {
    label: 'Tim Cutting',
    prefix: 'CUT',
    defaultSpec: 'Cutting Pola, Gelar Kain & Potong',
    accentBg: 'bg-blue-700',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    Icon: Scissors,
    fetch: () => api.getTimCutting(),
    create: (d) => api.createTimCutting(d),
    update: (id, d) => api.updateTimCutting(id, d),
    remove: (id) => api.deleteTimCutting(id),
  },
  qc: {
    label: 'Tim QC',
    prefix: 'QC',
    defaultSpec: 'Inspeksi Jahitan, Ukuran & Mutu',
    accentBg: 'bg-cyan-700',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    Icon: ShieldCheck,
    fetch: () => api.getTimQc(),
    create: (d) => api.createTimQc(d),
    update: (id, d) => api.updateTimQc(id, d),
    remove: (id) => api.deleteTimQc(id),
  },
  finishing: {
    label: 'Tim Finishing',
    prefix: 'FIN',
    defaultSpec: 'Finishing, Setrika Uap & Packing',
    accentBg: 'bg-teal-700',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    Icon: PackageCheck,
    fetch: () => api.getTimFinishing(),
    create: (d) => api.createTimFinishing(d),
    update: (id, d) => api.updateTimFinishing(id, d),
    remove: (id) => api.deleteTimFinishing(id),
  },
};

export default function TimDivisiMobile({ type = 'cutting' }) {
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.cutting;
  const Icon = cfg.Icon;

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    kodeTim: '',
    namaTim: '',
    username: '',
    password: '123456',
    kategori: 'Internal',
    spesialisasi: cfg.defaultSpec,
    kapasitasHarian: 250,
    telepon: '',
    status: 'Aktif',
    catatan: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await cfg.fetch();
      if (Array.isArray(data)) setList(data);
    } catch (err) {
      console.warn(`Gagal memuat ${cfg.label}:`, err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [type]);

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return list;
    const q = searchTerm.toLowerCase();
    return list.filter(
      (it) =>
        (it.kodeTim || '').toLowerCase().includes(q) ||
        (it.namaTim || '').toLowerCase().includes(q) ||
        (it.username || '').toLowerCase().includes(q) ||
        (it.telepon || '').toLowerCase().includes(q)
    );
  }, [list, searchTerm]);

  const handleOpenCreate = () => {
    setFormData({
      kodeTim: `${cfg.prefix}-${Date.now().toString().slice(-4)}`,
      namaTim: '',
      username: '',
      password: '123456',
      kategori: 'Internal',
      spesialisasi: cfg.defaultSpec,
      kapasitasHarian: 250,
      telepon: '',
      status: 'Aktif',
      catatan: '',
    });
    setEditingId(null);
    setModalMode('create');
  };

  const handleOpenEdit = (item) => {
    setFormData({
      kodeTim: item.kodeTim || '',
      namaTim: item.namaTim || '',
      username: item.username || '',
      password: item.password || '123456',
      kategori: item.kategori || 'Internal',
      spesialisasi: item.spesialisasi || cfg.defaultSpec,
      kapasitasHarian: Number(item.kapasitasHarian) || 250,
      telepon: item.telepon || '',
      status: item.status || 'Aktif',
      catatan: item.catatan || '',
    });
    setEditingId(item.id);
    setModalMode('edit');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await cfg.create(formData);
      } else {
        await cfg.update(editingId, formData);
      }
      setModalMode(null);
      await fetchData();
      Swal.fire({
        icon: 'success',
        title: 'Tersimpan',
        text: `${cfg.label} "${formData.namaTim}" berhasil disimpan.`,
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire('Error', err.message || `Gagal menyimpan ${cfg.label}`, 'error');
    }
  };

  const handleDelete = async (item) => {
    const res = await Swal.fire({
      title: `Hapus ${cfg.label}?`,
      text: `Hapus "${item.namaTim}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
    });
    if (res.isConfirmed) {
      try {
        await cfg.remove(item.id);
        await fetchData();
      } catch (err) {
        Swal.fire('Error', err.message || 'Gagal menghapus data', 'error');
      }
    }
  };

  return (
    <div className="space-y-3 select-none">
      {/* Search + Tambah */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={`Cari ${cfg.label}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 text-slate-800"
          />
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <button
          type="button"
          onClick={handleOpenCreate}
          className={`px-3 py-2 rounded-xl ${cfg.accentBg} text-white font-bold text-xs flex items-center gap-1 shadow-xs cursor-pointer shrink-0`}
        >
          <Plus className="w-4 h-4" />
          <span>Tambah</span>
        </button>
      </div>

      {/* List Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
          {loading ? `Memuat ${cfg.label}...` : `Belum ada data ${cfg.label}.`}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-mono font-bold text-[10.5px] px-1.5 py-0.2 rounded border ${cfg.badgeClass}`}>
                      {item.kodeTim}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {item.namaTim}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.spesialisasi || '-'}</p>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                    item.status === 'Aktif'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1.5 border-t border-slate-100">
                <div className="flex items-center gap-3 font-mono">
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3 h-3 text-sky-600" />
                    <strong>{item.username || item.kodeTim?.toLowerCase()}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Lock className="w-3 h-3" />
                    {item.password || '123456'}
                  </span>
                </div>
                <span className="font-mono font-bold text-slate-800">
                  {Number(item.kapasitasHarian || 0).toLocaleString('id-ID')} Pcs/Hr
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {item.telepon || '-'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Form Tambah / Edit */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 text-xs">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-slate-700" />
                <h3 className="font-black text-sm text-slate-900">
                  {modalMode === 'create' ? `Tambah ${cfg.label}` : `Edit ${cfg.label}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kode Tim</label>
                  <input
                    type="text"
                    required
                    value={formData.kodeTim}
                    onChange={(e) => setFormData({ ...formData, kodeTim: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold"
                  >
                    <option value="Internal">Internal</option>
                    <option value="Borongan">Borongan</option>
                    <option value="Mitra Luar">Mitra Luar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama {cfg.label}</label>
                <input
                  type="text"
                  required
                  value={formData.namaTim}
                  onChange={(e) => setFormData({ ...formData, namaTim: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kapasitas/Hari</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.kapasitasHarian}
                    onChange={(e) => setFormData({ ...formData, kapasitasHarian: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Non-Aktif">Non-Aktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Kontak / HP</label>
                <input
                  type="text"
                  value={formData.telepon}
                  onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
                />
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center gap-1.5 text-slate-800 font-bold text-[11px]">
                  <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                  <span>Akun Login {cfg.label}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono font-bold bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono font-bold bg-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 rounded-xl ${cfg.accentBg} text-white font-bold shadow-xs cursor-pointer`}
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
