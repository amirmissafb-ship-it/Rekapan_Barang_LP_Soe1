import React, { useMemo, useState, useEffect } from 'react';
import { Plus, Search, Banknote, X } from 'lucide-react';
import { JenisTransaksiCod, LionParcelDB, User } from '../types';
import { formatRupiah, getTodayStr } from '../utils/storage';

interface CodDfodPageProps {
  db: LionParcelDB;
  currentUser: User;
  initialSearch?: string;
  onClearInitialSearch?: () => void;
  onUpdateDB: (updater: (prev: LionParcelDB) => LionParcelDB) => void;
  onGoBayarResi: (resi: string) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const CodDfodPage: React.FC<CodDfodPageProps> = ({
  db,
  currentUser,
  initialSearch = '',
  onClearInitialSearch,
  onUpdateDB,
  onGoBayarResi,
  onToast,
}) => {
  const todayStr = getTodayStr();
  const [search, setSearch] = useState(initialSearch);
  const [jenisFilter, setJenisFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedResi, setSelectedResi] = useState('');
  const [tanggal, setTanggal] = useState(todayStr);
  const [pengirim, setPengirim] = useState('');
  const [jenis, setJenis] = useState<JenisTransaksiCod>('COD');
  const [nilai, setNilai] = useState('');
  const [keterangan, setKeterangan] = useState('');

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
      onClearInitialSearch?.();
    }
  }, [initialSearch, onClearInitialSearch]);

  const totals = useMemo(() => {
    const totalCod = db.transaksi_cod_dfod
      .filter((t) => t.jenis === 'COD')
      .reduce((acc, item) => acc + Number(item.nilai), 0);
    const totalDfod = db.transaksi_cod_dfod
      .filter((t) => t.jenis === 'DFOD')
      .reduce((acc, item) => acc + Number(item.nilai), 0);
    return { totalCod, totalDfod, grandTotal: totalCod + totalDfod };
  }, [db.transaksi_cod_dfod]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.transaksi_cod_dfod.filter((t) => {
      const bm = db.barang_masuk.find((b) => b.resi === t.resi);
      const matchQ =
        !q ||
        t.resi.toLowerCase().includes(q) ||
        (bm?.penerima || '').toLowerCase().includes(q);
      const matchJ = !jenisFilter || t.jenis === jenisFilter;
      const matchS = !statusFilter || t.status_bayar === statusFilter;
      return matchQ && matchJ && matchS;
    });
  }, [db.transaksi_cod_dfod, db.barang_masuk, search, jenisFilter, statusFilter]);

  const openModal = () => {
    setSelectedResi(db.barang_masuk[0]?.resi || '');
    setTanggal(todayStr);
    setPengirim('');
    setJenis('COD');
    setNilai('');
    setKeterangan('');
    setModalOpen(true);
  };

  const handleAddCod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResi) {
      onToast('Pilih Nomor Resi Barang Masuk terlebih dahulu.', 'danger');
      return;
    }
    if (db.transaksi_cod_dfod.some((t) => t.resi === selectedResi)) {
      onToast(`Resi ${selectedResi} sudah terdaftar di transaksi COD/DFOD!`, 'danger');
      return;
    }

    onUpdateDB((prev) => ({
      ...prev,
      transaksi_cod_dfod: [
        {
          id: Date.now(),
          tanggal,
          resi: selectedResi,
          pengirim: pengirim.trim(),
          jenis,
          nilai: Number(nilai),
          status_bayar: 'Belum Dibayar',
          keterangan: keterangan.trim(),
        },
        ...prev.transaksi_cod_dfod,
      ],
    }));

    setModalOpen(false);
    onToast(`Transaksi ${jenis} untuk ${selectedResi} berhasil ditambahkan!`);
  };

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Nilai COD</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#D91B24] mt-1.5">
            {formatRupiah(totals.totalCod)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Nilai DFOD</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {formatRupiah(totals.totalDfod)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Gabungan COD + DFOD</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1.5">
            {formatRupiah(totals.grandTotal)}
          </div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Rekapan Transaksi COD &amp; DFOD</h2>
            <p className="text-xs text-slate-500">
              Terhubung otomatis dengan Nomor Resi Barang Masuk atau tambah transaksi manual
            </p>
          </div>

          <button
            type="button"
            onClick={openModal}
            className="px-4 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Transaksi COD/DFOD</span>
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mb-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. Resi / Penerima..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
          </div>

          <select
            value={jenisFilter}
            onChange={(e) => setJenisFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Jenis (COD &amp; DFOD)</option>
            <option value="COD">COD</option>
            <option value="DFOD">DFOD</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Status Pembayaran</option>
            <option value="Belum Dibayar">Belum Dibayar</option>
            <option value="Dalam Proses">Dalam Proses</option>
            <option value="Sudah Dibayar">Sudah Dibayar</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
                <th className="py-3 px-3 whitespace-nowrap">Tgl Transaksi</th>
                <th className="py-3 px-3 whitespace-nowrap">No. Resi</th>
                <th className="py-3 px-3 whitespace-nowrap">Penerima</th>
                <th className="py-3 px-3 whitespace-nowrap">Pengirim</th>
                <th className="py-3 px-3 whitespace-nowrap">Jenis</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Nilai COD/DFOD</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Terbayar</th>
                <th className="py-3 px-3 whitespace-nowrap">Status Pembayaran</th>
                <th className="py-3 px-3 whitespace-nowrap">Kurir</th>
                <th className="py-3 px-3 whitespace-nowrap">Keterangan</th>
                {currentUser.role === 'ADMIN' && (
                  <th className="py-3 px-3 text-right whitespace-nowrap">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={currentUser.role === 'ADMIN' ? 11 : 10} className="py-10 px-4 text-center text-slate-500">
                    Tidak ada transaksi COD / DFOD yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredList.map((t) => {
                  const bm = db.barang_masuk.find((b) => b.resi === t.resi);
                  const totalTerbayar = db.pembayaran
                    .filter((p) => p.resi === t.resi)
                    .reduce((acc, item) => acc + Number(item.jumlah), 0);

                  const statusClass =
                    t.status_bayar === 'Sudah Dibayar'
                      ? 'text-emerald-700 font-semibold'
                      : t.status_bayar === 'Dalam Proses'
                      ? 'text-amber-700 font-semibold'
                      : 'text-[#D91B24] font-semibold';

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-600">
                        {t.tanggal}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#D91B24] whitespace-nowrap">
                        {t.resi}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {bm?.penerima || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{t.pengirim}</td>
                      <td
                        className={`py-2.5 px-3 font-mono font-bold whitespace-nowrap ${
                          t.jenis === 'COD' ? 'text-[#D91B24]' : 'text-slate-900'
                        }`}
                      >
                        {t.jenis}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatRupiah(t.nilai)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                        {formatRupiah(totalTerbayar)}
                      </td>
                      <td className={`py-2.5 px-3 whitespace-nowrap ${statusClass}`}>
                        {t.status_bayar}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {bm?.kurir || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-[180px]">
                        <div className="truncate" title={t.keterangan}>
                          {t.keterangan || '-'}
                        </div>
                      </td>
                      {currentUser.role === 'ADMIN' && (
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onGoBayarResi(t.resi)}
                            className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-700 hover:text-white text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>Bayar</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add COD/DFOD Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#14161B] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Tambah Transaksi COD / DFOD</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCod}>
              <div className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pilih Nomor Resi Barang Masuk *
                  </label>
                  <select
                    value={selectedResi}
                    onChange={(e) => setSelectedResi(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  >
                    {db.barang_masuk.map((b) => (
                      <option key={b.resi} value={b.resi}>
                        {b.resi} — {b.penerima}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Transaksi *
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pengirim / Merchant *
                  </label>
                  <input
                    type="text"
                    value={pengirim}
                    onChange={(e) => setPengirim(e.target.value)}
                    placeholder="Nama Toko / Pengirim"
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jenis Transaksi *
                    </label>
                    <select
                      value={jenis}
                      onChange={(e) => setJenis(e.target.value as JenisTransaksiCod)}
                      required
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                    >
                      <option value="COD">COD</option>
                      <option value="DFOD">DFOD</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nilai Tagihan (Rp) *
                    </label>
                    <input
                      type="number"
                      value={nilai}
                      onChange={(e) => setNilai(e.target.value)}
                      min="1000"
                      required
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="Catatan tambahan"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
