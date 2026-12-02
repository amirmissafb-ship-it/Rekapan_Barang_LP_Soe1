import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertCircle,
  Clock,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { LionParcelDB, PageId, User } from '../types';
import { formatRupiah, getTodayStr } from '../utils/storage';

type ChartMode = 'harian' | 'mingguan' | 'bulanan';

interface DashboardPageProps {
  db: LionParcelDB;
  currentUser: User;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

const DOUGHNUT_COLORS = ['#14161B', '#D91B24', '#64748B'];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  db,
  currentUser,
  onNavigate,
  onRefresh,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('harian');
  const todayStr = getTodayStr();

  const stats = useMemo(() => {
    const masukHariIni = db.barang_masuk.filter((b) => b.tanggal === todayStr).length;
    const kurirScan = db.barang_masuk.filter((b) => b.kategori === 'Kurir Scan').length;
    const kota = db.barang_masuk.filter((b) => b.kategori === 'Kota').length;
    const terusan = db.barang_masuk.filter((b) => b.kategori === 'Terusan').length;
    const terkirim = db.pengiriman.filter((p) => p.status === 'Terkirim').length;
    const belumTerkirim = db.pengiriman.filter((p) => p.status !== 'Terkirim').length;

    const codList = db.transaksi_cod_dfod.filter((t) => t.jenis === 'COD');
    const dfodList = db.transaksi_cod_dfod.filter((t) => t.jenis === 'DFOD');
    const totalCod = codList.reduce((acc, item) => acc + Number(item.nilai), 0);
    const totalDfod = dfodList.reduce((acc, item) => acc + Number(item.nilai), 0);

    const bayarCash = db.pembayaran
      .filter((p) => p.metode === 'CASH')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const bayarTransfer = db.pembayaran
      .filter((p) => p.metode === 'TRANSFER')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);
    const bayarStor = db.pembayaran
      .filter((p) => p.metode === 'STOR')
      .reduce((acc, item) => acc + Number(item.jumlah), 0);

    const unpaidCodList = db.transaksi_cod_dfod.filter((t) => t.status_bayar !== 'Sudah Dibayar');
    const totalSisaTagihan = unpaidCodList.reduce((sum, t) => {
      const paid = db.pembayaran
        .filter((p) => p.resi === t.resi)
        .reduce((a, b) => a + Number(b.jumlah), 0);
      return sum + Math.max(0, Number(t.nilai) - paid);
    }, 0);

    const undeliveredAlertList = db.pengiriman.filter(
      (p) => p.status === 'Belum Terkirim' || p.status === 'Gagal Antar'
    );

    return {
      masukHariIni,
      kurirScan,
      kota,
      terusan,
      terkirim,
      belumTerkirim,
      codCount: codList.length,
      dfodCount: dfodList.length,
      totalCod,
      totalDfod,
      bayarCash,
      bayarTransfer,
      bayarStor,
      unpaidCodCount: unpaidCodList.length,
      totalSisaTagihan,
      undeliveredAlertCount: undeliveredAlertList.length,
    };
  }, [db, todayStr]);

  const barChartData = useMemo(() => {
    if (chartMode === 'harian') {
      const items = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const ds = `${year}-${month}-${day}`;
        items.push({
          label: `${day}/${month}`,
          masuk: db.barang_masuk.filter((b) => b.tanggal === ds).length,
          terkirim: db.pengiriman.filter(
            (p) => p.tanggal_terkirim === ds && p.status === 'Terkirim'
          ).length,
        });
      }
      return items;
    }

    if (chartMode === 'mingguan') {
      const totalM = db.barang_masuk.length;
      const totalT = db.pengiriman.filter((p) => p.status === 'Terkirim').length;
      return [
        { label: 'Minggu 1', masuk: Math.max(1, Math.floor(totalM * 0.2)), terkirim: Math.floor(totalT * 0.2) },
        { label: 'Minggu 2', masuk: Math.floor(totalM * 0.25), terkirim: Math.floor(totalT * 0.25) },
        { label: 'Minggu 3', masuk: Math.floor(totalM * 0.25), terkirim: Math.floor(totalT * 0.25) },
        { label: 'Minggu 4', masuk: totalM, terkirim: totalT },
      ];
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const curMonth = new Date().getMonth();
    const totalT = db.pengiriman.filter((p) => p.status === 'Terkirim').length;
    return months.map((m, idx) => ({
      label: m,
      masuk: idx === curMonth ? db.barang_masuk.length : 0,
      terkirim: idx === curMonth ? totalT : 0,
    }));
  }, [chartMode, db]);

  const categoryChartData = useMemo(
    () => [
      { name: 'Kurir Scan', value: stats.kurirScan },
      { name: 'Kota', value: stats.kota },
      { name: 'Terusan', value: stats.terusan },
    ],
    [stats.kurirScan, stats.kota, stats.terusan]
  );

  const hasCategoryData = stats.kurirScan + stats.kota + stats.terusan > 0;

  return (
    <div className="space-y-6">
      {/* Reminder Alerts */}
      {(stats.unpaidCodCount > 0 || stats.undeliveredAlertCount > 0) && (
        <div className="space-y-2.5">
          {stats.unpaidCodCount > 0 && ['ADMIN', 'DIREKTUR'].includes(currentUser.role) && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 text-sm text-slate-800">
                <AlertCircle className="w-4 h-4 text-[#D91B24] shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <span className="font-bold text-[#D91B24]">Pengingat COD / DFOD Belum Dibayar: </span>
                  <span>
                    Terdapat <strong className="font-mono tabular-nums">{stats.unpaidCodCount} resi</strong> dengan sisa tagihan sebesar{' '}
                    <strong className="font-mono tabular-nums text-slate-900">{formatRupiah(stats.totalSisaTagihan)}</strong> yang belum disetor lunas.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cod-dfod')}
                className="px-3.5 py-1.5 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Lihat Rincian</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {stats.undeliveredAlertCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 text-sm text-slate-800">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <span className="font-bold text-amber-800">Pengingat Barang Belum Terkirim: </span>
                  <span>
                    Terdapat <strong className="font-mono tabular-nums">{stats.undeliveredAlertCount} paket</strong> masih berstatus Belum Terkirim atau Gagal Antar dan perlu ditindaklanjuti.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(currentUser.role === 'DIREKTUR' ? 'laporan' : 'pengiriman')}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Pantau Paket</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Row 1: Operational Summary */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Barang Masuk &amp; Pengiriman</h2>
            <p className="text-xs text-slate-500">Volume paket masuk hari ini, sebaran kategori, dan status pengantaran</p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="no-print px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Data</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Masuk Hari Ini</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {stats.masukHariIni}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Resi hari ini</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Kurir Scan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {stats.kurirScan}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Kategori 1</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Masuk Kota</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#D91B24] mt-1.5">
              {stats.kota}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Kategori 2</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Masuk Terusan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {stats.terusan}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Kategori 3</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Sudah Terkirim</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1.5">
              {stats.terkirim}
            </div>
            <div className="text-[11px] text-emerald-700/80 mt-1">Status selesai</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Belum Terkirim</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1.5">
              {stats.belumTerkirim}
            </div>
            <div className="text-[11px] text-amber-700/80 mt-1">Dalam antrean</div>
          </div>
        </div>
      </section>

      {/* Row 2: COD, DFOD & Payments Summary */}
      <section>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900">Ringkasan COD, DFOD &amp; Setoran Pembayaran</h2>
          <p className="text-xs text-slate-500">Akumulasi nilai tagihan dan total setoran masuk berdasarkan metode</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Total Transaksi COD</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#D91B24] mt-1.5">
              {formatRupiah(stats.totalCod)}
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {stats.codCount} Resi COD
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Total Transaksi DFOD</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {formatRupiah(stats.totalDfod)}
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {stats.dfodCount} Resi DFOD
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Pembayaran Cash</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1.5">
              {formatRupiah(stats.bayarCash)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Tunai di kasir</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Pembayaran Transfer</div>
            <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1.5">
              {formatRupiah(stats.bayarTransfer)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Rekening / QRIS</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Pembayaran Stor</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {formatRupiah(stats.bayarStor)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Setoran kurir / pusat</div>
          </div>
        </div>
      </section>

      {/* Row 3: Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Grafik Statistik Barang Masuk &amp; Pengiriman</h3>
              <p className="text-xs text-slate-500">Perbandingan volume barang masuk vs paket terkirim</p>
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(['harian', 'mingguan', 'bulanan'] as ChartMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartMode(mode)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    chartMode === mode
                      ? 'bg-[#D91B24] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="masuk" name="Barang Masuk" fill="#D91B24" radius={[5, 5, 0, 0]} maxBarSize={36} />
                <Bar dataKey="terkirim" name="Sudah Terkirim" fill="#14161B" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Proporsi Kategori Barang</h3>
            <p className="text-xs text-slate-500">Kurir Scan, Wilayah Kota, dan Terusan</p>
          </div>

          <div className="flex-1 min-h-[240px] flex items-center justify-center">
            {hasCategoryData ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={DOUGHNUT_COLORS[idx % DOUGHNUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400">Belum ada data kategori barang.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
