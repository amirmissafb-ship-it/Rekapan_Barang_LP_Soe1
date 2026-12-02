import React from 'react';
import {
  PieChart,
  PackagePlus,
  Truck,
  HandCoins,
  CreditCard,
  FileSpreadsheet,
  Users,
  Database,
  LogOut,
  X,
  PackageCheck,
} from 'lucide-react';
import { PageId, User, UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard Utama', icon: PieChart },
  { id: 'barang-masuk', label: 'Barang Masuk', icon: PackagePlus, roles: ['ADMIN', 'KURIR'] },
  { id: 'pengiriman', label: 'Status Pengiriman', icon: Truck, roles: ['ADMIN', 'KURIR'] },
  { id: 'cod-dfod', label: 'Rekapan COD & DFOD', icon: HandCoins, roles: ['ADMIN', 'DIREKTUR'] },
  { id: 'pembayaran', label: 'Pembayaran COD/DFOD', icon: CreditCard, roles: ['ADMIN'] },
  { id: 'laporan', label: 'Laporan & Cetak', icon: FileSpreadsheet, roles: ['DIREKTUR', 'ADMIN'] },
  { id: 'master-data', label: 'Kurir, Wilayah & User', icon: Users, roles: ['ADMIN'] },
  { id: 'xampp-setup', label: 'SQL, PHP & Panduan XAMPP', icon: Database, roles: ['ADMIN'] },
];

interface SidebarProps {
  currentUser: User;
  activePage: PageId;
  isDesktopCollapsed: boolean;
  isMobileOpen: boolean;
  onNavigate: (page: PageId) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activePage,
  isDesktopCollapsed,
  isMobileOpen,
  onNavigate,
  onCloseMobile,
  onLogout,
  onToast,
}) => {
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(currentUser.role)
  );

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed top-0 left-0 z-50 h-screen w-[264px] bg-[#14161B] text-white flex flex-col border-r border-white/10 transition-transform duration-200 ease-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isDesktopCollapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 bg-[#D91B24] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <PackageCheck className="w-5 h-5 text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight leading-none truncate">
                LION PARCEL
              </div>
              <div className="text-[11px] text-white/85 font-medium mt-0.5 truncate">
                Rekapan &amp; Monitoring
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-white/90 hover:bg-black/15 cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Profile Strip */}
        <div className="px-4 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D91B24] text-white flex items-center justify-center text-sm font-bold shrink-0">
              {currentUser.nama.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{currentUser.nama}</div>
              <div className="text-xs text-slate-400 font-medium">
                {currentUser.role} · @{currentUser.username}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu utama">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D91B24] text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Install & Logout Footer */}
        <div className="p-4 border-t border-white/10 shrink-0 space-y-2">
          <PWAInstallButton variant="sidebar" onToast={onToast} />
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/40 text-red-300 hover:bg-[#D91B24] hover:border-[#D91B24] hover:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Aplikasi</span>
          </button>
        </div>
      </aside>
    </>
  );
};
