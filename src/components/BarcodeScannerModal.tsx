import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, QrCode, CameraOff } from 'lucide-react';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
  onScanError: (message: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  onScanError,
}) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setCameraError(null);

    const startScanner = async () => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (!isMounted) return;

      try {
        const scanner = new Html5Qrcode('lp-qr-reader');
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decodedText) => {
            if (!isMounted) return;
            onScanSuccess(decodedText.trim().toUpperCase());
            onClose();
          },
          () => {
            // ignore continuous frame decode misses
          }
        );
      } catch {
        if (!isMounted) return;
        const msg = 'Kamera tidak tersedia atau izin ditolak. Gunakan input nomor resi manual.';
        setCameraError(msg);
        onScanError(msg);
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {
            try {
              scanner.clear();
            } catch {
              // ignore cleanup errors
            }
          });
      }
    };
  }, [isOpen, onClose, onScanSuccess, onScanError]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Scan Barcode atau QR Code Resi"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-5 py-4 bg-[#14161B] text-white flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <QrCode className="w-4 h-4 text-[#D91B24]" />
            <span>Scan Barcode / QR Code Resi</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Tutup scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {cameraError ? (
            <div className="py-10 px-4 rounded-lg bg-slate-50 border border-slate-200 text-center space-y-2">
              <CameraOff className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">Akses Kamera Tidak Tersedia</p>
              <p className="text-xs text-slate-500">{cameraError}</p>
            </div>
          ) : (
            <div
              id="lp-qr-reader"
              className="w-full min-h-[240px] rounded-lg overflow-hidden bg-slate-950"
            />
          )}
          <p className="text-xs text-slate-500 text-center mt-3">
            Arahkan kamera ke barcode atau QR Code pada label resi Lion Parcel.
          </p>
        </div>
      </div>
    </div>
  );
};
