import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, MonitorDown, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'sidebar' | 'login';
  onToast?: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'topbar',
  onToast,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Sembunyikan tombol jika aplikasi sudah berjalan dalam mode terinstal (standalone)
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onToast?.('Rekapan Lion Parcel berhasil diinstal di perangkat Anda!', 'success');
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap'
      : variant === 'login'
      ? 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap'
      : 'px-3 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const label =
    variant === 'login'
      ? 'Instal Aplikasi di Perangkat'
      : variant === 'sidebar'
      ? 'Instal di Perangkat'
      : 'Instal Aplikasi';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        title="Instal Rekapan Lion Parcel di perangkat Anda"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Instalasi Aplikasi di Perangkat"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl text-left">
            <div className="px-5 py-4 bg-[#14161B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Smartphone className="w-4 h-4 text-[#D91B24]" />
                <span>Instal Rekapan Lion Parcel</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-600 leading-relaxed">
              {isIOS ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-900">
                    Cara instal di iPhone / iPad (Safari):
                  </p>
                  <ol className="space-y-2.5">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-red-50 text-[#D91B24] font-mono font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        Ketuk ikon <strong className="text-slate-900">Bagikan (Share)</strong>{' '}
                        <Share className="w-3.5 h-3.5 inline text-slate-700" /> di bilah bawah Safari.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-red-50 text-[#D91B24] font-mono font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        Gulir ke bawah lalu pilih{' '}
                        <strong className="text-slate-900">Tambah ke Layar Utama</strong>{' '}
                        <PlusSquare className="w-3.5 h-3.5 inline text-slate-700" />.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-red-50 text-[#D91B24] font-mono font-bold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>
                        Ketuk <strong className="text-slate-900">Tambah (Add)</strong> di pojok kanan atas.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-900">
                    Cara instal di Android &amp; Komputer (Chrome / Edge):
                  </p>

                  {isInIframe && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                      Buka tautan aplikasi ini langsung di tab browser baru (bukan di dalam jendela pratinjau) agar dialog instalasi otomatis dari browser muncul.
                    </div>
                  )}

                  <ol className="space-y-2.5">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-red-50 text-[#D91B24] font-mono font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        <strong className="text-slate-900">Komputer (Chrome / Edge):</strong> Klik ikon{' '}
                        <MonitorDown className="w-3.5 h-3.5 inline text-slate-700" />{' '}
                        <strong className="text-slate-900">Instal</strong> di ujung kanan bilah alamat browser, atau klik tombol <em>Instal Aplikasi</em> setelah membuka URL langsung.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-red-50 text-[#D91B24] font-mono font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        <strong className="text-slate-900">HP Android (Chrome):</strong> Ketuk menu{' '}
                        <strong className="text-slate-900">⋮ (titik tiga)</strong> di kanan atas, lalu pilih{' '}
                        <strong className="text-slate-900">Instal aplikasi</strong> atau{' '}
                        <strong className="text-slate-900">Tambahkan ke layar utama</strong>.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <Check className="w-3.5 h-3.5" />
                  Mendukung mode offline &amp; layar penuh
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
