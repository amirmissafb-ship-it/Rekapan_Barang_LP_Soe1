import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Printer, FileSpreadsheet, FileText } from 'lucide-react';
import { LionParcelDB, User } from '../types';
import { formatRupiah, getTodayStr } from '../utils/storage';

interface LaporanPageProps {
  db: LionParcelDB;
  currentUser: User;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const LaporanPage: React.FC<LaporanPageProps> = ({ db, currentUser, onToast }) => {
  const todayStr = getTodayStr();

  const [periode, setPeriode] = useState<'semua' | 'harian' | 'mingguan' | 'bulanan' | 'custom'>(
    'semua'
  );
  const [tglAwal, setTglAwal] = useState('');
  const [tglAkhir, setTglAkhir] = useState('');
  const [kurir, setKurir] = useState('');
  const [kategori, setKategori] = useState('');
  const [filterKhusus, setFilterKhusus] = useState('');

  const handlePeriodeChange = (
    mode: 'semua' | 'harian' | 'mingguan' | 'bulanan' | 'custom'
  ) => {
    setPeriode(mode);
    if (mode === 'semua') {
      setTglAwal('');
      setTglAkhir('');
    } else if (mode === 'harian') {
      setTglAwal(todayStr);
      setTglAkhir(todayStr);
    } else if (mode === 'mingguan') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      setTglAwal(`${y}-${m}-${day}`);
      setTglAkhir(todayStr);
    } else if (mode === 'bulanan') {
      const d = new Date();
      setTglAwal(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
      setTglAkhir(todayStr);
    }
  };

  const rows = useMemo(() => {
    return db.barang_masuk
      .map((b) => {
        const p = db.pengiriman.find((x) => x.resi === b.resi);
        const trx = db.transaksi_cod_dfod.find((x) => x.resi === b.resi);
        const pays = db.pembayaran.filter((x) => x.resi === b.resi);
        const totalBayar = pays.reduce((acc, item) => acc + Number(item.jumlah), 0);
        const metodeList = [...new Set(pays.map((x) => x.metode))].join(', ') || '-';

        return {
          ...b,
          status_kirim: p?.status || 'Belum Terkirim',
          layanan: trx ? trx.jenis : 'REGULER',
          tagihan: trx ? Number(trx.nilai) : 0,
          terbayar: totalBayar,
          metode_bayar: metodeList,
        };
      })
      .filter((r) => {
        if (tglAwal && r.tanggal < tglAwal) return false;
        if (tglAkhir && r.tanggal > tglAkhir) return false;
        if (kurir && r.kurir !== kurir) return false;
        if (kategori && r.kategori !== kategori) return false;
        if (filterKhusus) {
          if (['Terkirim', 'Belum Terkirim'].includes(filterKhusus) && r.status_kirim !== filterKhusus) {
            return false;
          }
          if (['COD', 'DFOD'].includes(filterKhusus) && r.layanan !== filterKhusus) {
            return false;
          }
          if (
            ['CASH', 'TRANSFER', 'STOR'].includes(filterKhusus) &&
            !r.metode_bayar.includes(filterKhusus)
          ) {
            return false;
          }
        }
        return true;
      });
  }, [db, tglAwal, tglAkhir, kurir, kategori, filterKhusus]);

  const totals = useMemo(() => {
    const tagihan = rows.reduce((acc, item) => acc + item.tagihan, 0);
    const terbayar = rows.reduce((acc, item) => acc + item.terbayar, 0);
    return { paket: rows.length, tagihan, terbayar };
  }, [rows]);

  const exportLaporan = (ext: 'xlsx' | 'csv') => {
    const exportData = rows.map((r, i) => ({
      No: i + 1,
      Tanggal: r.tanggal,
      'No. Resi': r.resi,
      Penerima: r.penerima,
      Kurir: r.kurir,
      Kategori: r.kategori,
      'Status Kirim': r.status_kirim,
      Layanan: r.layanan,
      'Tagihan COD/DFOD': r.tagihan,
      Terbayar: r.terbayar,
      'Metode Bayar': r.metode_bayar,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Lion_Parcel');
    XLSX.writeFile(wb, `Laporan_Lion_Parcel_${todayStr}.${ext}`);
    onToast(`Laporan berhasil diexport ke format .${ext.toUpperCase()}`);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      {/* Top Action Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Laporan Operasional &amp; Keuangan Lion Parcel
          </h2>
          <p className="text-xs text-slate-500">
            Filter dinamis berdasarkan periode, kurir, wilayah, status pengiriman, dan metode pembayaran
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={() => exportLaporan('xlsx')}
            className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportLaporan('csv')}
            className="px-3.5 py-2 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print mt-4 pb-5 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Periode Cepat
          </label>
          <select
            value={periode}
            onChange={(e) =>
              handlePeriodeChange(
                e.target.value as 'semua' | 'harian' | 'mingguan' | 'bulanan' | 'custom'
              )
            }
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="semua">Semua Waktu</option>
            <option value="harian">Hari Ini</option>
            <option value="mingguan">7 Hari Terakhir</option>
            <option value="bulanan">Bulan Ini</option>
            <option value="custom">Rentang Tanggal</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Dari Tanggal
          </label>
          <input
            type="date"
            value={tglAwal}
            onChange={(e) => {
              setPeriode('custom');
              setTglAwal(e.target.value);
            }}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Sampai Tanggal
          </label>
          <input
            type="date"
            value={tglAkhir}
            onChange={(e) => {
              setPeriode('custom');
              setTglAkhir(e.target.value);
            }}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kurir</label>
          <select
            value={kurir}
            onChange={(e) => setKurir(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Kurir</option>
            {db.kurir.map((k) => (
              <option key={k.id} value={k.nama}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Kategori / Wilayah
          </label>
          <select
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Kategori</option>
            <option value="Kurir Scan">Kurir Scan</option>
            <option value="Kota">Wilayah Kota</option>
            <option value="Terusan">Wilayah Terusan</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Status / Jenis
          </label>
          <select
            value={filterKhusus}
            onChange={(e) => setFilterKhusus(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Data</option>
            <option value="Terkirim">Barang Terkirim</option>
            <option value="Belum Terkirim">Belum Terkirim</option>
            <option value="COD">Transaksi COD</option>
            <option value="DFOD">Transaksi DFOD</option>
            <option value="CASH">Bayar CASH</option>
            <option value="TRANSFER">Bayar TRANSFER</option>
            <option value="STOR">Bayar STOR</option>
          </select>
        </div>
      </div>

      {/* Official Print Header */}
      <div className="mt-5 pb-3 border-b border-slate-200 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#D91B24] tracking-tight">
            LAPORAN REKAPAN LION PARCEL
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Periode: {tglAwal || 'Awal'} s/d {tglAkhir || 'Sekarang'} · Dicetak oleh:{' '}
            {currentUser.nama}
          </p>
        </div>

        <div className="text-left sm:text-right text-xs space-y-0.5">
          <div>
            Total Paket:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{totals.paket}</strong>
          </div>
          <div>
            Total Tagihan COD/DFOD:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatRupiah(totals.tagihan)}
            </strong>{' '}
            · Terbayar:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">
              {formatRupiah(totals.terbayar)}
            </strong>
          </div>
        </div>
      </div>

      {/* Report Table */}
      <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
              <th className="py-2.5 px-3 whitespace-nowrap">No</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
              <th className="py-2.5 px-3 whitespace-nowrap">No. Resi</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Penerima</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Kurir</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Kategori</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Status Kirim</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Layanan</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Tagihan COD/DFOD</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Terbayar</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Metode Bayar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-10 px-4 text-center text-slate-500">
                  Tidak ada data laporan pada rentang dan filter yang dipilih.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">{i + 1}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-600">
                    {r.tanggal}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {r.resi}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{r.penerima}</td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{r.kurir}</td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{r.kategori}</td>
                  <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{r.status_kirim}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                    {r.layanan}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {formatRupiah(r.tagihan)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                    {formatRupiah(r.terbayar)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                    {r.metode_bayar}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
