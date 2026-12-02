import React, { useMemo, useState, useEffect } from 'react';
import { Search, Pencil, X } from 'lucide-react';
import { LionParcelDB, StatusPengiriman } from '../types';
import { getTodayStr } from '../utils/storage';

interface PengirimanPageProps {
  db: LionParcelDB;
  initialSearch?: string;
  onClearInitialSearch?: () => void;
  onUpdateDB: (updater: (prev: LionParcelDB) => LionParcelDB) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const PengirimanPage: React.FC<PengirimanPageProps> = ({
  db,
  initialSearch = '',
  onClearInitialSearch,
  onUpdateDB,
  onToast,
}) => {
  const todayStr = getTodayStr();
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('');

  // Modal state
  const [editingResi, setEditingResi] = useState<string | null>(null);
  const [modalStatus, setModalStatus] = useState<StatusPengiriman>('Belum Terkirim');
  const [modalTanggal, setModalTanggal] = useState(todayStr);
  const [modalKet, setModalKet] = useState('');

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
      onClearInitialSearch?.();
    }
  }, [initialSearch, onClearInitialSearch]);

  const summary = useMemo(() => {
    const total = db.pengiriman.length;
    const sukses = db.pengiriman.filter((p) => p.status === 'Terkirim').length;
    const belum = db.pengiriman.filter((p) => p.status === 'Belum Terkirim').length;
    const gagal = db.pengiriman.filter((p) => p.status === 'Gagal Antar').length;
    const retur = db.pengiriman.filter((p) => p.status === 'Retur').length;
    const sla = total > 0 ? ((sukses / total) * 100).toFixed(1) : '0.0';
    return { sukses, belum, gagal, retur, sla };
  }, [db.pengiriman]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.pengiriman
      .map((p) => {
        const bm = db.barang_masuk.find((b) => b.resi === p.resi);
        return {
          resi: p.resi,
          status: p.status,
          tanggal_terkirim: p.tanggal_terkirim,
          keterangan_kirim: p.keterangan,
          tanggal_masuk: bm?.tanggal || '-',
          penerima: bm?.penerima || '-',
          alamat: bm?.alamat || '-',
          kurir: bm?.kurir || '-',
          kategori: bm?.kategori || '-',
        };
      })
      .filter((item) => {
        const matchQ =
          !q ||
          item.resi.toLowerCase().includes(q) ||
          item.penerima.toLowerCase().includes(q);
        const matchSt = !statusFilter || item.status === statusFilter;
        return matchQ && matchSt;
      });
  }, [db.pengiriman, db.barang_masuk, search, statusFilter]);

  const openModal = (resi: string) => {
    const item = db.pengiriman.find((p) => p.resi === resi);
    if (!item) return;
    setEditingResi(item.resi);
    setModalStatus(item.status);
    setModalTanggal(item.tanggal_terkirim || todayStr);
    setModalKet(item.keterangan || '');
  };

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResi) return;

    onUpdateDB((prev) => ({
      ...prev,
      pengiriman: prev.pengiriman.map((p) =>
        p.resi === editingResi
          ? {
              ...p,
              status: modalStatus,
              tanggal_terkirim: modalStatus === 'Terkirim' ? modalTanggal : '',
              keterangan: modalKet.trim(),
            }
          : p
      ),
    }));

    onToast(`Status resi ${editingResi} diperbarui menjadi ${modalStatus}`);
    setEditingResi(null);
  };

  const getStatusStyle = (status: StatusPengiriman) => {
    switch (status) {
      case 'Terkirim':
        return 'text-emerald-700 font-semibold';
      case 'Gagal Antar':
        return 'text-[#D91B24] font-semibold';
      case 'Retur':
        return 'text-slate-900 font-semibold';
      default:
        return 'text-amber-700 font-semibold';
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Terkirim</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {summary.sukses}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Belum Terkirim</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {summary.belum}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Gagal Antar</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#D91B24] mt-1">
            {summary.gagal}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Retur</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.retur}
          </div>
        </div>

        <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Persentase Keberhasilan (SLA)
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {summary.sla}%
            </div>
          </div>
          <div className="text-right text-xs text-slate-400 font-mono tabular-nums">
            {summary.sukses} / {db.pengiriman.length} paket
          </div>
        </div>
      </div>

      {/* Monitoring Table Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Monitoring Status Pengiriman Paket</h2>
            <p className="text-xs text-slate-500">
              Update status pengantaran paket oleh kurir secara real-time
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari Resi / Penerima..."
                className="pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            >
              <option value="">Semua Status</option>
              <option value="Belum Terkirim">Belum Terkirim</option>
              <option value="Terkirim">Terkirim</option>
              <option value="Gagal Antar">Gagal Antar</option>
              <option value="Retur">Retur</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
                <th className="py-3 px-3 whitespace-nowrap">Tgl Masuk</th>
                <th className="py-3 px-3 whitespace-nowrap">No. Resi</th>
                <th className="py-3 px-3 whitespace-nowrap">Penerima</th>
                <th className="py-3 px-3 whitespace-nowrap">Alamat</th>
                <th className="py-3 px-3 whitespace-nowrap">Kurir</th>
                <th className="py-3 px-3 whitespace-nowrap">Kategori</th>
                <th className="py-3 px-3 whitespace-nowrap">Status Pengiriman</th>
                <th className="py-3 px-3 whitespace-nowrap">Tgl Terkirim</th>
                <th className="py-3 px-3 whitespace-nowrap">Keterangan</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 px-4 text-center text-slate-500">
                    Tidak ada data pengiriman yang sesuai filter.
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.resi} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-600">
                      {m.tanggal_masuk}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#D91B24] whitespace-nowrap">
                      {m.resi}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {m.penerima}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[200px]">
                      <div className="truncate" title={m.alamat}>
                        {m.alamat}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{m.kurir}</td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{m.kategori}</td>
                    <td className={`py-2.5 px-3 whitespace-nowrap ${getStatusStyle(m.status)}`}>
                      {m.status}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-600">
                      {m.tanggal_terkirim || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[200px]">
                      <div className="truncate" title={m.keterangan_kirim}>
                        {m.keterangan_kirim || '-'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openModal(m.resi)}
                        className="px-3 py-1.5 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Ubah</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Status Modal */}
      {editingResi && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#D91B24] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Update Status Pengiriman</h3>
              <button
                type="button"
                onClick={() => setEditingResi(null)}
                className="p-1 rounded-md text-white/90 hover:bg-black/15 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStatus}>
              <div className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Resi
                  </label>
                  <input
                    type="text"
                    value={editingResi}
                    readOnly
                    className="w-full px-3 py-2 text-sm font-mono font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Pengiriman *
                  </label>
                  <select
                    value={modalStatus}
                    onChange={(e) => setModalStatus(e.target.value as StatusPengiriman)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  >
                    <option value="Belum Terkirim">Belum Terkirim</option>
                    <option value="Terkirim">Terkirim</option>
                    <option value="Gagal Antar">Gagal Antar</option>
                    <option value="Retur">Retur</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Terkirim / Update
                  </label>
                  <input
                    type="date"
                    value={modalTanggal}
                    onChange={(e) => setModalTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan / Nama Penerima Paket
                  </label>
                  <input
                    type="text"
                    value={modalKet}
                    onChange={(e) => setModalKet(e.target.value)}
                    placeholder="Contoh: Diterima ybs / Rumah kosong"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingResi(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
