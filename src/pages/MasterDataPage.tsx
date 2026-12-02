import React, { useState, useRef } from 'react';
import { Plus, Trash2, Download, Upload, Shield, Users, Bike } from 'lucide-react';
import { LionParcelDB, UserRole } from '../types';
import { downloadTextFile, getTodayStr, hashSimple } from '../utils/storage';

interface MasterDataPageProps {
  db: LionParcelDB;
  onUpdateDB: (updater: (prev: LionParcelDB) => LionParcelDB) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const MasterDataPage: React.FC<MasterDataPageProps> = ({
  db,
  onUpdateDB,
  onToast,
}) => {
  const restoreInputRef = useRef<HTMLInputElement>(null);

  // Kurir form
  const [kurirNama, setKurirNama] = useState('');
  const [kurirWilayah, setKurirWilayah] = useState('');

  // User form
  const [userNama, setUserNama] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('KURIR');

  const handleAddKurir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kurirNama.trim() || !kurirWilayah.trim()) return;
    onUpdateDB((prev) => ({
      ...prev,
      kurir: [
        ...prev.kurir,
        { id: Date.now(), nama: kurirNama.trim(), wilayah: kurirWilayah.trim() },
      ],
    }));
    setKurirNama('');
    setKurirWilayah('');
    onToast('Kurir baru berhasil ditambahkan!');
  };

  const handleDeleteKurir = (id: number) => {
    onUpdateDB((prev) => ({
      ...prev,
      kurir: prev.kurir.filter((k) => k.id !== id),
    }));
    onToast('Data kurir dihapus.', 'info');
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const uname = userUsername.trim();
    if (!uname || !userNama.trim() || !userPassword) return;
    if (db.users.some((u) => u.username === uname)) {
      onToast('Username sudah digunakan! Pilih username lain.', 'danger');
      return;
    }

    onUpdateDB((prev) => ({
      ...prev,
      users: [
        ...prev.users,
        {
          id: Date.now(),
          nama: userNama.trim(),
          username: uname,
          password: hashSimple(userPassword),
          role: userRole,
        },
      ],
    }));
    setUserNama('');
    setUserUsername('');
    setUserPassword('');
    setUserRole('KURIR');
    onToast('Pengguna baru berhasil dibuat!');
  };

  const handleDeleteUser = (id: number) => {
    onUpdateDB((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== id),
    }));
    onToast('Pengguna berhasil dihapus.', 'info');
  };

  const handleBackup = () => {
    downloadTextFile(`Backup_LionParcel_${getTodayStr()}.json`, JSON.stringify(db, null, 2));
    onToast('File backup database berhasil diunduh!');
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.target?.result || '')) as LionParcelDB;
        if (Array.isArray(parsed.barang_masuk) && Array.isArray(parsed.users)) {
          onUpdateDB(() => parsed);
          onToast('Database berhasil dipulihkan dari file backup!');
        } else {
          onToast('Format file backup tidak valid!', 'danger');
        }
      } catch {
        onToast('Gagal membaca file JSON backup!', 'danger');
      } finally {
        if (restoreInputRef.current) restoreInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column: Kurir & Backup */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Bike className="w-4 h-4 text-[#D91B24]" />
            <h2 className="text-sm font-bold text-slate-900">Data Kurir &amp; Wilayah Tugas</h2>
          </div>

          <form onSubmit={handleAddKurir} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
            <input
              type="text"
              value={kurirNama}
              onChange={(e) => setKurirNama(e.target.value)}
              placeholder="Nama Kurir Baru..."
              required
              className="sm:col-span-5 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
            <input
              type="text"
              value={kurirWilayah}
              onChange={(e) => setKurirWilayah(e.target.value)}
              placeholder="Area Tugas..."
              required
              className="sm:col-span-5 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold flex items-center justify-center cursor-pointer"
              title="Tambah Kurir"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <ul className="divide-y divide-slate-200 border-t border-slate-200">
            {db.kurir.map((k) => (
              <li
                key={k.id}
                className="py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{k.nama}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-slate-600">{k.wilayah}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteKurir(k.id)}
                  className="p-1.5 rounded-md text-slate-400 hover:text-[#D91B24] hover:bg-red-50 transition-colors cursor-pointer"
                  aria-label={`Hapus ${k.nama}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-[#D91B24]" />
            <h2 className="text-sm font-bold text-slate-900">Backup &amp; Restore Database</h2>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed mb-4">
            Unduh cadangan seluruh data aplikasi ke format JSON atau pulihkan kembali data operasional dari file backup.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleBackup}
              className="px-4 py-2 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup Database (.json)</span>
            </button>

            <label className="px-4 py-2 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-[#D91B24] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleRestore}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: User & Role Management */}
      <div className="lg:col-span-7">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-[#D91B24]" />
            <h2 className="text-sm font-bold text-slate-900">Manajemen Pengguna &amp; Hak Akses</h2>
          </div>

          <form
            onSubmit={handleAddUser}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pb-4 mb-4 border-b border-slate-200"
          >
            <input
              type="text"
              value={userNama}
              onChange={(e) => setUserNama(e.target.value)}
              placeholder="Nama Lengkap"
              required
              className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
            <input
              type="text"
              value={userUsername}
              onChange={(e) => setUserUsername(e.target.value)}
              placeholder="Username"
              required
              className="sm:col-span-3 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
            <input
              type="password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
              placeholder="Password"
              required
              className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
            <div className="sm:col-span-3 flex gap-1.5">
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              >
                <option value="DIREKTUR">DIREKTUR</option>
                <option value="ADMIN">ADMIN</option>
                <option value="KURIR">KURIR</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold shrink-0 cursor-pointer"
                title="Tambah Pengguna"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
                  <th className="py-2.5 px-3">Nama</th>
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">Level Akses</th>
                  <th className="py-2.5 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {db.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{u.nama}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{u.username}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#D91B24]">
                      {u.role}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {u.username !== 'admin' ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.id)}
                          className="px-2.5 py-1 rounded-md border border-red-200 text-[#D91B24] hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          Hapus
                        </button>
                      ) : (
                        <span className="text-slate-400">Akun Utama</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
