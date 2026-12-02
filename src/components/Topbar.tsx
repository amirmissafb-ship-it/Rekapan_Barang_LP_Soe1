import React, { useState, useRef, useEffect } from 'react';
import { Menu, Bell, HandCoins, Truck, CheckCircle2 } from 'lucide-react';
import { LionParcelDB, PageId, User } from '../types';
import { formatRupiah } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard Utama',
  'barang-masuk': 'Manajemen Barang Masuk',
  pengiriman: 'Monitoring Status Pengiriman',
  'cod-dfod': 'Rekapan Transaksi COD & DFOD',
  pembayaran: 'Pembayaran & Setoran COD/DFOD',
  laporan: 'Laporan Operasional & Keuangan',
  'master-data': 'Master Kurir, Pengguna & Backup',
  'xampp-setup': 'Instalasi XAMPP, SQL & Backend PHP',
};

interface TopbarProps {
  activePage: PageId;
  db: LionParcelDB;
  currentUser: User;
  onToggleSidebar: () => void;
  onReminderClick: (type: 'cod' | 'kirim', resi: string) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  activePage,
  db,
  currentUser,
  onToggleSidebar,
  onReminderClick,
  onToast,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unpaidCodList = db.transaksi_cod_dfod.filter((t) => t.status_bayar !== 'Sudah Dibayar');
  const undeliveredList = db.pengiriman.filter(
    (p) => p.status === 'Belum Terkirim' || p.status === 'Gagal Antar'
  );
  const totalAlerts = unpaidCodList.length + undeliveredList.length;

  const formattedDate = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Menu trigger & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer shrink-0"
          aria-label="Toggle navigasi"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
            {PAGE_TITLES[activePage]}
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block truncate">{formattedDate}</p>
        </div>
      </div>

      {/* Right: Functional Install Button, Notification Bell & Role Summary */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
          <span className="font-semibold text-slate-800">{currentUser.nama}</span>
          <span aria-hidden="true">·</span>
          <span>{currentUser.role}</span>
        </div>

        <PWAInstallButton variant="topbar" onToast={onToast} />

        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
            aria-label="Notifikasi Pengingat"
            aria-expanded={notifOpen}
          >
            <Bell className="w-4 h-4 text-[#D91B24]" />
            {totalAlerts > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D91B24] text-white text-[10px] font-bold font-mono flex items-center justify-center tabular-nums">
                {totalAlerts}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 bg-[#14161B] text-white flex items-center justify-between">
                <span className="text-xs font-bold">Pengingat Sistem</span>
                <span className="text-xs font-mono text-red-300 tabular-nums">
                  {totalAlerts} Peringatan
                </span>
              </div>

              <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
                {totalAlerts === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    <span>Semua COD/DFOD lunas dan seluruh paket telah terkirim.</span>
                  </div>
                ) : (
                  <>
                    {unpaidCodList.map((t) => {
                      const bm = db.barang_masuk.find((b) => b.resi === t.resi);
                      const terbayar = db.pembayaran
                        .filter((p) => p.resi === t.resi)
                        .reduce((acc, item) => acc + Number(item.jumlah), 0);
                      const sisa = Math.max(0, Number(t.nilai) - terbayar);

                      return (
                        <button
                          key={`cod-${t.id}`}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onReminderClick('cod', t.resi);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-red-50/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#D91B24]">
                            <span className="flex items-center gap-1.5">
                              <HandCoins className="w-3.5 h-3.5" />
                              {t.jenis} Belum Lunas
                            </span>
                            <span className="font-mono tabular-nums">{formatRupiah(sisa)}</span>
                          </div>
                          <div className="text-xs text-slate-800 mt-1">
                            Resi <span className="font-mono font-semibold">{t.resi}</span> ·{' '}
                            {bm?.penerima || '-'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {t.status_bayar} · Kurir {bm?.kurir || '-'}
                          </div>
                        </button>
                      );
                    })}

                    {undeliveredList.map((p) => {
                      const bm = db.barang_masuk.find((b) => b.resi === p.resi);
                      return (
                        <button
                          key={`kirim-${p.resi}`}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onReminderClick('kirim', p.resi);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-amber-50/70 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-700">
                            <span className="flex items-center gap-1.5">
                              <Truck className="w-3.5 h-3.5" />
                              {p.status}
                            </span>
                            <span className="text-[11px] font-medium text-slate-600">
                              {bm?.kategori || '-'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-800 mt-1">
                            Resi <span className="font-mono font-semibold">{p.resi}</span> ·{' '}
                            {bm?.penerima || '-'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Masuk {bm?.tanggal || '-'} · Kurir {bm?.kurir || '-'}
                          </div>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
