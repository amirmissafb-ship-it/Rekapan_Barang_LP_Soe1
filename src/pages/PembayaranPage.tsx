import React, { useMemo, useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { LionParcelDB, MetodePembayaran, User } from '../types';
import { formatRupiah, getTodayStr } from '../utils/storage';

interface PembayaranPageProps {
  db: LionParcelDB;
  currentUser: User;
  preselectedResi?: string;
  onClearPreselectedResi?: () => void;
  onUpdateDB: (updater: (prev: LionParcelDB) => LionParcelDB) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const PembayaranPage: React.FC<PembayaranPageProps> = ({
  db,
  currentUser,
  preselectedResi = '',
  onClearPreselectedResi,
  onUpdateDB,
  onToast,
}) => {
  const todayStr = getTodayStr();

  const [tanggal, setTanggal] = useState(todayStr);
  const [selectedResi, setSelectedResi] = useState('');
  const [jumlah, setJumlah] = useState('');
  const [metode, setMetode] = useState<MetodePembayaran>('CASH');
  const [petugas, setPetugas] = useState(currentUser.nama);
  const [bukti, setBukti] = useState('');
  const [keterangan, setKeterangan] = useState('');

  const selectedContext = useMemo(() => {
    if (!selectedResi) return null;
    const trx = db.transaksi_cod_dfod.find((t) => t.resi === selectedResi);
    if (!trx) return null;
    const bm = db.barang_masuk.find((b) => b.resi === selectedResi);
    const sudahBayar = db.pembayaran
      .filter((p) => p.resi === selectedResi)
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const sisa = Math.max(0, Number(trx.nilai) - sudahBayar);
    return {
      trx,
      penerima: bm?.penerima || '-',
      sudahBayar,
      sisa,
    };
  }, [selectedResi, db.transaksi_cod_dfod, db.barang_masuk, db.pembayaran]);

  const selectResiAndPrefill = (resi: string) => {
    setSelectedResi(resi);
    if (!resi) {
      setJumlah('');
      return;
    }
    const trx = db.transaksi_cod_dfod.find((t) => t.resi === resi);
    if (!trx) return;
    const sudahBayar = db.pembayaran
      .filter((p) => p.resi === resi)
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const sisa = Math.max(0, Number(trx.nilai) - sudahBayar);
    setJumlah(sisa > 0 ? String(sisa) : '');
  };

  useEffect(() => {
    if (preselectedResi) {
      selectResiAndPrefill(preselectedResi);
      onClearPreselectedResi?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedResi]);

  const summary = useMemo(() => {
    const cash = db.pembayaran
      .filter((p) => p.metode === 'CASH')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const transfer = db.pembayaran
      .filter((p) => p.metode === 'TRANSFER')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const stor = db.pembayaran
      .filter((p) => p.metode === 'STOR')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);

    let bayarCod = 0;
    let bayarDfod = 0;
    db.pembayaran.forEach((p) => {
      const trx = db.transaksi_cod_dfod.find((t) => t.resi === p.resi);
      if (trx?.jenis === 'COD') bayarCod += Number(p.jumlah);
      if (trx?.jenis === 'DFOD') bayarDfod += Number(p.jumlah);
    });

    const totalSemuaTagihan = db.transaksi_cod_dfod.reduce(
      (acc, item) => acc + Number(item.nilai),
      0
    );
    const totalSemuaBayar = cash + transfer + stor;
    const sisaBelumSetor = Math.max(0, totalSemuaTagihan - totalSemuaBayar);

    return { cash, transfer, stor, bayarCod, bayarDfod, sisaBelumSetor };
  }, [db.pembayaran, db.transaksi_cod_dfod]);

  const inputBayarNum = Number(jumlah || 0);
  const showUnderpaymentWarning =
    selectedContext !== null &&
    selectedContext.sisa > 0 &&
    inputBayarNum > 0 &&
    inputBayarNum < selectedContext.sisa;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContext) {
      onToast('Pilih Nomor Resi COD/DFOD terlebih dahulu.', 'danger');
      return;
    }

    const parsedJumlah = Number(jumlah);
    if (!parsedJumlah || parsedJumlah <= 0) {
      onToast('Masukkan jumlah pembayaran yang valid.', 'danger');
      return;
    }

    const resi = selectedContext.trx.resi;

    onUpdateDB((prev) => {
      const newPayment = {
        id: Date.now(),
        tanggal,
        resi,
        jumlah: parsedJumlah,
        metode,
        petugas: petugas.trim(),
        bukti: bukti.trim(),
        keterangan: keterangan.trim(),
      };
      const updatedPayments = [newPayment, ...prev.pembayaran];
      const totalTerbayar = updatedPayments
        .filter((p) => p.resi === resi)
        .reduce((acc, item) => acc + Number(item.jumlah), 0);

      const updatedTrx = prev.transaksi_cod_dfod.map((t) => {
        if (t.resi !== resi) return t;
        const status_bayar: 'Sudah Dibayar' | 'Dalam Proses' | 'Belum Dibayar' =
          totalTerbayar >= Number(t.nilai)
            ? 'Sudah Dibayar'
            : totalTerbayar > 0
            ? 'Dalam Proses'
            : 'Belum Dibayar';
        return { ...t, status_bayar };
      });

      return {
        ...prev,
        pembayaran: updatedPayments,
        transaksi_cod_dfod: updatedTrx,
      };
    });

    onToast(`Pembayaran sebesar ${formatRupiah(parsedJumlah)} untuk resi ${resi} berhasil dicatat!`);
    setSelectedResi('');
    setJumlah('');
    setBukti('');
    setKeterangan('');
    setTanggal(todayStr);
    setPetugas(currentUser.nama);
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Cash</div>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {formatRupiah(summary.cash)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Transfer</div>
          <div className="text-lg font-bold font-mono tabular-nums text-blue-700 mt-1">
            {formatRupiah(summary.transfer)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Stor</div>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatRupiah(summary.stor)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Bayar COD</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[#D91B24] mt-1">
            {formatRupiah(summary.bayarCod)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Bayar DFOD</div>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatRupiah(summary.bayarDfod)}
          </div>
        </div>

        <div className="bg-[#D91B24] rounded-xl border border-[#D91B24] p-4 text-white">
          <div className="text-xs font-medium text-white/85">Sisa Belum Setor</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-1">
            {formatRupiah(summary.sisaBelumSetor)}
          </div>
        </div>
      </div>

      {/* Main Payment Form & History Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="pb-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Input Setoran / Pembayaran COD &amp; DFOD
          </h2>
          <p className="text-xs text-slate-500">
            Pilih Nomor Resi COD/DFOD untuk mencatat setoran Cash, Transfer, atau Stor
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 pb-6 border-b border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Pembayaran *
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Nomor Resi COD/DFOD *
              </label>
              <select
                value={selectedResi}
                onChange={(e) => selectResiAndPrefill(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              >
                <option value="">-- Pilih Resi COD / DFOD --</option>
                {db.transaksi_cod_dfod.map((t) => {
                  const bm = db.barang_masuk.find((b) => b.resi === t.resi);
                  return (
                    <option key={t.id} value={t.resi}>
                      {t.resi} ({t.jenis}) — {bm?.penerima || '-'} [{t.status_bayar}]
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Transaksi
              </label>
              <input
                type="text"
                value={selectedContext?.trx.jenis || ''}
                readOnly
                placeholder="-"
                className="w-full px-3 py-2 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Penerima
              </label>
              <input
                type="text"
                value={selectedContext?.penerima || ''}
                readOnly
                placeholder="-"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total Tagihan (Rp)
              </label>
              <input
                type="text"
                value={
                  selectedContext
                    ? `${formatRupiah(selectedContext.trx.nilai)} (Sisa: ${formatRupiah(selectedContext.sisa)})`
                    : ''
                }
                readOnly
                placeholder="-"
                className="w-full px-3 py-2 text-sm font-mono font-bold text-[#D91B24] bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Pembayaran (Rp) *
              </label>
              <input
                type="number"
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                min="1"
                required
                className="w-full px-3 py-2 text-sm font-mono font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Metode Pembayaran *
              </label>
              <select
                value={metode}
                onChange={(e) => setMetode(e.target.value as MetodePembayaran)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              >
                <option value="CASH">CASH (Tunai)</option>
                <option value="TRANSFER">TRANSFER Bank / QRIS</option>
                <option value="STOR">STOR (Setor Langsung)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Petugas Penerima Uang *
              </label>
              <input
                type="text"
                value={petugas}
                onChange={(e) => setPetugas(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Bukti Transaksi / Ref *
              </label>
              <input
                type="text"
                value={bukti}
                onChange={(e) => setBukti(e.target.value)}
                placeholder="Contoh: TRX-2026001 / Struk"
                required
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keterangan
              </label>
              <input
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan setoran..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
              />
            </div>
          </div>

          {showUnderpaymentWarning && selectedContext && (
            <div className="mt-4 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Peringatan: Jumlah pembayaran kurang{' '}
                <strong className="font-mono tabular-nums">
                  {formatRupiah(selectedContext.sisa - inputBayarNum)}
                </strong>{' '}
                dari sisa tagihan. Status akan tercatat sebagai <strong>Dalam Proses</strong> (Belum Lunas).
              </span>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Simpan Pembayaran</span>
            </button>
          </div>
        </form>

        {/* Payment History Table */}
        <div className="mt-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Riwayat Transaksi Pembayaran</h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
                  <th className="py-3 px-3 whitespace-nowrap">Tgl Bayar</th>
                  <th className="py-3 px-3 whitespace-nowrap">No. Resi</th>
                  <th className="py-3 px-3 whitespace-nowrap">Jenis</th>
                  <th className="py-3 px-3 whitespace-nowrap">Penerima</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Total Tagihan</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Jumlah Bayar</th>
                  <th className="py-3 px-3 whitespace-nowrap">Metode</th>
                  <th className="py-3 px-3 whitespace-nowrap">No. Bukti</th>
                  <th className="py-3 px-3 whitespace-nowrap">Petugas</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {db.pembayaran.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 px-4 text-center text-slate-500">
                      Belum ada riwayat setoran pembayaran.
                    </td>
                  </tr>
                ) : (
                  db.pembayaran.map((p) => {
                    const trx = db.transaksi_cod_dfod.find((t) => t.resi === p.resi);
                    const bm = db.barang_masuk.find((b) => b.resi === p.resi);
                    const isLunas = trx?.status_bayar === 'Sudah Dibayar';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-600">
                          {p.tanggal}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#D91B24] whitespace-nowrap">
                          {p.resi}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {trx?.jenis || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                          {bm?.penerima || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {formatRupiah(trx?.nilai || 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 whitespace-nowrap">
                          {formatRupiah(p.jumlah)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-blue-700 whitespace-nowrap">
                          {p.metode}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                          {p.bukti}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{p.petugas}</td>
                        <td
                          className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                            isLunas ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isLunas ? 'Lunas' : 'Belum Lunas'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
