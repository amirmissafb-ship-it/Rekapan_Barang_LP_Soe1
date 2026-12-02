import React, { useState } from 'react';
import { Lock, User as UserIcon, ArrowRight, PackageCheck, ShieldCheck } from 'lucide-react';
import { User } from '../types';
import { hashSimple } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  users: User[];
  onLogin: (user: User) => void;
  onToast?: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ users, onLogin, onToast }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    const p = password.trim();
    const found = users.find((item) => item.username === u && item.password === hashSimple(p));

    if (!found) {
      setError('Username atau password salah. Silakan periksa kembali kredensial Anda.');
      return;
    }

    setError('');
    onLogin(found);
  };

  const fillDemo = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen w-full bg-[#111318] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 bg-white rounded-2xl overflow-hidden border border-slate-800/40 shadow-2xl">
        {/* Brand Panel */}
        <div className="md:col-span-5 bg-[#14161B] text-white p-8 sm:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/10">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[#D91B24] flex items-center justify-center mb-6">
              <PackageCheck className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance leading-tight">
              Rekapan Lion Parcel
            </h1>
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              Sistem manajemen operasional untuk pencatatan barang masuk, pemantauan pengiriman kurir, rekapan tagihan COD &amp; DFOD, dan pelaporan setoran harian.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 space-y-2.5 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Kategori Distribusi</span>
              <span className="text-slate-200 font-medium">Kurir Scan · Kota · Terusan</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Layanan Tagihan</span>
              <span className="text-slate-200 font-medium">Reguler · COD · DFOD</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Metode Setoran</span>
              <span className="text-slate-200 font-medium">Cash · Transfer · Stor</span>
            </div>
          </div>
        </div>

        {/* Form Panel */}
        <div className="md:col-span-7 p-8 sm:p-10 bg-white flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Masuk ke Sistem</h2>
            <p className="text-sm text-slate-500 mt-1">
              Gunakan akun Direktur, Admin, atau Kurir untuk mengakses ruang kerja Anda.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username..."
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24] transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password..."
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91B24] focus-visible:ring-offset-2"
            >
              <span>Masuk ke Sistem</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Role Switcher */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#D91B24]" />
              <span>Akun Demo Multi-Role (klik untuk mengisi otomatis)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('direktur', 'direktur123')}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900">Direktur</div>
                <div className="text-[11px] font-mono text-slate-500 truncate">direktur</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin', 'admin123')}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900">Admin</div>
                <div className="text-[11px] font-mono text-slate-500 truncate">admin</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('kurir', 'kurir123')}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900">Kurir</div>
                <div className="text-[11px] font-mono text-slate-500 truncate">kurir</div>
              </button>
            </div>

            <div className="mt-4">
              <PWAInstallButton variant="login" onToast={onToast} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
