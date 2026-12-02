import React, { useState } from 'react';
import { Download, Copy, Check, Server, FolderTree, ListOrdered } from 'lucide-react';
import {
  FOLDER_TREE,
  PHP_BACKEND_CODE,
  SQL_SCHEMA_CODE,
} from '../data/xamppTemplates';
import { downloadTextFile } from '../utils/storage';

interface XamppSetupPageProps {
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const XamppSetupPage: React.FC<XamppSetupPageProps> = ({ onToast }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, content: string, label: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedKey(key);
      onToast(`${label} berhasil disalin ke clipboard!`);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      onToast('Gagal menyalin kode ke clipboard.', 'danger');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 text-[#D91B24]">
          <Server className="w-4 h-4" />
          <h2 className="text-base font-bold text-slate-900">
            Paket Instalasi XAMPP, Struktur Folder, MySQL (.SQL) &amp; PHP Backend
          </h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Gunakan kode produksi di bawah ini untuk menjalankan aplikasi pada server lokal{' '}
          <strong className="text-slate-700">XAMPP (Apache + MySQL + PHP)</strong> dengan database relasional penuh.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Folder Tree & Steps */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-2">
              <FolderTree className="w-4 h-4 text-[#D91B24]" />
              <span>1. Struktur Folder (htdocs/rekapan_lion_parcel)</span>
            </div>
            <pre className="bg-[#14161B] text-slate-100 font-mono text-xs p-4 rounded-xl overflow-x-auto leading-relaxed">
              {FOLDER_TREE}
            </pre>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-3">
              <ListOrdered className="w-4 h-4 text-[#D91B24]" />
              <span>2. Langkah Instalasi di XAMPP</span>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                Buka <strong className="text-slate-800">XAMPP Control Panel</strong>, klik{' '}
                <strong className="text-slate-800">Start</strong> pada modul{' '}
                <strong className="text-slate-800">Apache</strong> dan{' '}
                <strong className="text-slate-800">MySQL</strong>.
              </li>
              <li>
                Buka browser menuju{' '}
                <code className="font-mono text-[#D91B24] bg-red-50 px-1.5 py-0.5 rounded">
                  http://localhost/phpmyadmin
                </code>
                .
              </li>
              <li>
                Buat database baru bernama{' '}
                <code className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                  db_lion_parcel
                </code>
                .
              </li>
              <li>
                Klik tab <strong className="text-slate-800">Import</strong>, lalu unggah script SQL di samping (klik tombol <em>Download .SQL</em>).
              </li>
              <li>
                Simpan seluruh file ke folder{' '}
                <code className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                  C:\xampp\htdocs\rekapan_lion_parcel\
                </code>
                .
              </li>
              <li>
                Akses aplikasi melalui{' '}
                <code className="font-mono text-[#D91B24] bg-red-50 px-1.5 py-0.5 rounded">
                  http://localhost/rekapan_lion_parcel/
                </code>
                .
              </li>
              <li>
                Login awal: Username{' '}
                <code className="font-mono font-semibold text-slate-900">admin</code> · Password{' '}
                <code className="font-mono font-semibold text-slate-900">admin123</code>.
              </li>
            </ol>
          </div>
        </div>

        {/* Right: SQL & PHP Code Blocks */}
        <div className="lg:col-span-7 space-y-6">
          {/* SQL */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-bold text-slate-900">
                3. File Database MySQL (
                <code className="font-mono text-[#D91B24]">database_lion_parcel.sql</code>)
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy('sql', SQL_SCHEMA_CODE, 'Script SQL')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'sql' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'sql' ? 'Tersalin' : 'Salin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile('database_lion_parcel.sql', SQL_SCHEMA_CODE);
                    onToast('File database_lion_parcel.sql diunduh!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .SQL</span>
                </button>
              </div>
            </div>
            <pre className="bg-[#14161B] text-slate-100 font-mono text-[11px] p-4 rounded-xl max-h-[340px] overflow-auto leading-relaxed">
              {SQL_SCHEMA_CODE}
            </pre>
          </div>

          {/* PHP */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-bold text-slate-900">
                4. Backend PHP API &amp; Koneksi (
                <code className="font-mono text-[#D91B24]">api/proses_api.php</code>)
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy('php', PHP_BACKEND_CODE, 'Script PHP')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'php' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'php' ? 'Tersalin' : 'Salin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile('proses_api.php', PHP_BACKEND_CODE);
                    onToast('File proses_api.php diunduh!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .PHP</span>
                </button>
              </div>
            </div>
            <pre className="bg-[#14161B] text-slate-100 font-mono text-[11px] p-4 rounded-xl max-h-[340px] overflow-auto leading-relaxed">
              {PHP_BACKEND_CODE}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
