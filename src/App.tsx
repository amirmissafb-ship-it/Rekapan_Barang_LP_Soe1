import { useState, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { LionParcelDB, PageId, ToastMessage, User } from './types';
import { loadDB, saveDB } from './utils/storage';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardPage } from './pages/DashboardPage';
import { BarangMasukPage } from './pages/BarangMasukPage';
import { PengirimanPage } from './pages/PengirimanPage';
import { CodDfodPage } from './pages/CodDfodPage';
import { PembayaranPage } from './pages/PembayaranPage';
import { LaporanPage } from './pages/LaporanPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { XamppSetupPage } from './pages/XamppSetupPage';

export default function App() {
  const [db, setDb] = useState<LionParcelDB>(() => loadDB());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Cross-page navigation helpers (e.g., clicking a reminder or "Bayar" button)
  const [preselectedPayResi, setPreselectedPayResi] = useState('');
  const [codInitialSearch, setCodInitialSearch] = useState('');
  const [kirimInitialSearch, setKirimInitialSearch] = useState('');

  const showToast = useCallback(
    (message: string, type: 'success' | 'danger' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const updateDB = useCallback((updater: (prev: LionParcelDB) => LionParcelDB) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDB(next);
      return next;
    });
  }, []);

  const handleRefresh = useCallback(() => {
    setDb(loadDB());
    showToast('Data diperbarui dari penyimpanan lokal.', 'info');
  }, [showToast]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setActivePage('dashboard');
    showToast(`Selamat datang, ${user.nama} (${user.role})`, 'success');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsMobileOpen(false);
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setIsMobileOpen(false);
  };

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsDesktopCollapsed((prev) => !prev);
    }
  };

  const handleGoBayarResi = (resi: string) => {
    setPreselectedPayResi(resi);
    setActivePage('pembayaran');
  };

  const handleReminderClick = (type: 'cod' | 'kirim', resi: string) => {
    if (!currentUser) return;
    if (type === 'cod') {
      if (currentUser.role === 'ADMIN') {
        handleGoBayarResi(resi);
      } else if (currentUser.role === 'DIREKTUR') {
        setCodInitialSearch(resi);
        setActivePage('cod-dfod');
      } else {
        showToast('Akses pembayaran COD/DFOD hanya untuk Admin/Direktur.', 'danger');
      }
    } else {
      if (['ADMIN', 'KURIR'].includes(currentUser.role)) {
        setKirimInitialSearch(resi);
        setActivePage('pengiriman');
      } else {
        setActivePage('laporan');
      }
    }
  };

  return (
    <>
      {!currentUser ? (
        <LoginScreen users={db.users} onLogin={handleLogin} onToast={showToast} />
      ) : (
        <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
          <Sidebar
            currentUser={currentUser}
            activePage={activePage}
            isDesktopCollapsed={isDesktopCollapsed}
            isMobileOpen={isMobileOpen}
            onNavigate={handleNavigate}
            onCloseMobile={() => setIsMobileOpen(false)}
            onLogout={handleLogout}
            onToast={showToast}
          />

          <div
            className={`print-full-width min-h-screen flex flex-col transition-[margin] duration-200 ease-out ${
              isDesktopCollapsed ? 'lg:ml-0' : 'lg:ml-[264px]'
            }`}
          >
            <Topbar
              activePage={activePage}
              db={db}
              currentUser={currentUser}
              onToggleSidebar={handleToggleSidebar}
              onReminderClick={handleReminderClick}
              onToast={showToast}
            />

            <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
              {activePage === 'dashboard' && (
                <DashboardPage
                  db={db}
                  currentUser={currentUser}
                  onNavigate={handleNavigate}
                  onRefresh={handleRefresh}
                />
              )}

              {activePage === 'barang-masuk' && (
                <BarangMasukPage db={db} onUpdateDB={updateDB} onToast={showToast} />
              )}

              {activePage === 'pengiriman' && (
                <PengirimanPage
                  db={db}
                  initialSearch={kirimInitialSearch}
                  onClearInitialSearch={() => setKirimInitialSearch('')}
                  onUpdateDB={updateDB}
                  onToast={showToast}
                />
              )}

              {activePage === 'cod-dfod' && (
                <CodDfodPage
                  db={db}
                  currentUser={currentUser}
                  initialSearch={codInitialSearch}
                  onClearInitialSearch={() => setCodInitialSearch('')}
                  onUpdateDB={updateDB}
                  onGoBayarResi={handleGoBayarResi}
                  onToast={showToast}
                />
              )}

              {activePage === 'pembayaran' && (
                <PembayaranPage
                  db={db}
                  currentUser={currentUser}
                  preselectedResi={preselectedPayResi}
                  onClearPreselectedResi={() => setPreselectedPayResi('')}
                  onUpdateDB={updateDB}
                  onToast={showToast}
                />
              )}

              {activePage === 'laporan' && (
                <LaporanPage db={db} currentUser={currentUser} onToast={showToast} />
              )}

              {activePage === 'master-data' && (
                <MasterDataPage db={db} onUpdateDB={updateDB} onToast={showToast} />
              )}

              {activePage === 'xampp-setup' && <XamppSetupPage onToast={showToast} />}
            </main>
          </div>
        </div>
      )}

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
          aria-live="polite"
        >
          {toasts.map((toast) => {
            const bgClass =
              toast.type === 'success'
                ? 'bg-emerald-700 text-white border-emerald-800'
                : toast.type === 'danger'
                ? 'bg-[#D91B24] text-white border-[#B0141C]'
                : 'bg-[#14161B] text-white border-slate-800';
            const Icon =
              toast.type === 'success'
                ? CheckCircle2
                : toast.type === 'danger'
                ? AlertCircle
                : Info;

            return (
              <div
                key={toast.id}
                className={`px-4 py-3 rounded-xl border shadow-lg flex items-start gap-2.5 text-xs font-semibold ${bgClass}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="p-0.5 rounded hover:bg-white/15 cursor-pointer shrink-0"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
