import React, { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  QrCode,
  FileSpreadsheet,
  Download,
  Camera,
  Save,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  BarangMasuk,
  KategoriBarang,
  LionParcelDB,
} from '../types';
import { formatRupiah, getTodayStr } from '../utils/storage';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { ConfirmModal } from '../components/ConfirmModal';

interface BarangMasukPageProps {
  db: LionParcelDB;
  onUpdateDB: (updater: (prev: LionParcelDB) => LionParcelDB) => void;
  onToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export const BarangMasukPage: React.FC<BarangMasukPageProps> = ({
  db,
  onUpdateDB,
  onToast,
}) => {
  const todayStr = getTodayStr();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [editId, setEditId] = useState<number | null>(null);
  const [tanggal, setTanggal] = useState(todayStr);
  const [resi, setResi] = useState('');
  const [penerima, setPenerima] = useState('');
  const [hp, setHp] = useState('');
  const [alamat, setAlamat] = useState('');
  const [kurir, setKurir] = useState(db.kurir[0]?.nama || '');
  const [asal, setAsal] = useState('');
  const [kategori, setKategori] = useState<KategoriBarang>('Kurir Scan');
  const [jumlah, setJumlah] = useState('1');
  const [jenisCod, setJenisCod] = useState<'NON-COD' | 'COD' | 'DFOD'>('NON-COD');
  const [nilaiCod, setNilaiCod] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // Filters
  const [filterSearch, setFilterSearch] = useState('');
  const [filterTanggal, setFilterTanggal] = useState('');
  const [filterKurir, setFilterKurir] = useState('');
  const [filterKategori, setFilterKategori] = useState('');

  // Modals
  const [scannerOpen, setScannerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BarangMasuk | null>(null);

  const resetForm = () => {
    setEditId(null);
    setTanggal(todayStr);
    setResi('');
    setPenerima('');
    setHp('');
    setAlamat('');
    setKurir(db.kurir[0]?.nama || '');
    setAsal('');
    setKategori('Kurir Scan');
    setJumlah('1');
    setJenisCod('NON-COD');
    setNilaiCod('');
    setKeterangan('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanResi = resi.trim().toUpperCase();
    if (!cleanResi) return;

    const duplicate = db.barang_masuk.find(
      (b) => b.resi === cleanResi && b.id !== editId
    );
    if (duplicate) {
      onToast(`Gagal: Nomor Resi ${cleanResi} sudah tercatat sebelumnya!`, 'danger');
      return;
    }

    const activeKurir = kurir || db.kurir[0]?.nama || 'Kurir Umum';
    const payload: BarangMasuk = {
      id: editId ?? Date.now(),
      tanggal,
      resi: cleanResi,
      penerima: penerima.trim(),
      hp: hp.trim(),
      alamat: alamat.trim(),
      kurir: activeKurir,
      asal: asal.trim(),
      kategori,
      jumlah: Number(jumlah) || 1,
      keterangan: keterangan.trim(),
    };

    if (editId !== null) {
      onUpdateDB((prev) => {
        const oldItem = prev.barang_masuk.find((b) => b.id === editId);
        const oldResi = oldItem?.resi;
        return {
          ...prev,
          barang_masuk: prev.barang_masuk.map((b) => (b.id === editId ? payload : b)),
          pengiriman: prev.pengiriman.map((p) =>
            p.resi === oldResi ? { ...p, resi: cleanResi } : p
          ),
          transaksi_cod_dfod: prev.transaksi_cod_dfod.map((t) =>
            t.resi === oldResi ? { ...t, resi: cleanResi } : t
          ),
          pembayaran: prev.pembayaran.map((py) =>
            py.resi === oldResi ? { ...py, resi: cleanResi } : py
          ),
        };
      });
      onToast(`Data resi ${cleanResi} berhasil diperbarui!`);
    } else {
      const parsedNilaiCod = Number(nilaiCod || 0);
      onUpdateDB((prev) => ({
        ...prev,
        barang_masuk: [payload, ...prev.barang_masuk],
        pengiriman: [
          {
            resi: cleanResi,
            status: 'Belum Terkirim',
            tanggal_terkirim: '',
            keterangan: 'Paket baru masuk gudang',
          },
          ...prev.pengiriman,
        ],
        transaksi_cod_dfod:
          jenisCod === 'COD' || jenisCod === 'DFOD'
            ? [
                {
                  id: Date.now() + 1,
                  tanggal: payload.tanggal,
                  resi: cleanResi,
                  pengirim: payload.asal,
                  jenis: jenisCod,
                  nilai: parsedNilaiCod,
                  status_bayar: 'Belum Dibayar',
                  keterangan: payload.keterangan,
                },
                ...prev.transaksi_cod_dfod,
              ]
            : prev.transaksi_cod_dfod,
      }));
      onToast(`Barang masuk ${cleanResi} berhasil ditambahkan!`);
    }

    resetForm();
  };

  const handleEdit = (item: BarangMasuk) => {
    setEditId(item.id);
    setTanggal(item.tanggal);
    setResi(item.resi);
    setPenerima(item.penerima);
    setHp(item.hp);
    setAlamat(item.alamat);
    setKurir(item.kurir);
    setAsal(item.asal);
    setKategori(item.kategori);
    setJumlah(String(item.jumlah));
    setKeterangan(item.keterangan);
    const existingCod = db.transaksi_cod_dfod.find((t) => t.resi === item.resi);
    if (existingCod) {
      setJenisCod(existingCod.jenis);
      setNilaiCod(String(existingCod.nilai));
    } else {
      setJenisCod('NON-COD');
      setNilaiCod('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const targetResi = deleteTarget.resi;
    const targetId = deleteTarget.id;

    onUpdateDB((prev) => ({
      ...prev,
      barang_masuk: prev.barang_masuk.filter((b) => b.id !== targetId),
      pengiriman: prev.pengiriman.filter((p) => p.resi !== targetResi),
      transaksi_cod_dfod: prev.transaksi_cod_dfod.filter((t) => t.resi !== targetResi),
      pembayaran: prev.pembayaran.filter((py) => py.resi !== targetResi),
    }));
    onToast(`Resi ${targetResi} dan data terkait telah dihapus.`, 'danger');
    setDeleteTarget(null);
  };

  const downloadTemplateExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        tanggal: todayStr,
        resi: 'LP99001122',
        penerima: 'Contoh Penerima',
        hp: '08123456789',
        alamat: 'Jl. Contoh No. 1',
        kurir: db.kurir[0]?.nama || 'Ahmad Fauzi',
        asal: 'Jakarta',
        kategori: 'Kota',
        jumlah_kg: 1.5,
        jenis_cod: 'COD',
        nilai_cod: 150000,
        keterangan: 'Contoh import',
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Barang_Masuk');
    XLSX.writeFile(wb, 'Template_Import_Lion_Parcel.xlsx');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          workbook.Sheets[workbook.SheetNames[0]]
        );

        let added = 0;
        let skipped = 0;
        const existingResis = new Set(db.barang_masuk.map((b) => b.resi));

        const newBarang: BarangMasuk[] = [];
        const newPengiriman: LionParcelDB['pengiriman'] = [];
        const newCod: LionParcelDB['transaksi_cod_dfod'] = [];

        rows.forEach((r, idx) => {
          const rowResi = String(r.resi || '').trim().toUpperCase();
          if (!rowResi || existingResis.has(rowResi)) {
            skipped++;
            return;
          }
          existingResis.add(rowResi);

          const rowTgl = String(r.tanggal || todayStr);
          const rawKat = String(r.kategori || 'Kota');
          const validKat: KategoriBarang =
            rawKat === 'Kurir Scan' || rawKat === 'Kota' || rawKat === 'Terusan'
              ? rawKat
              : 'Kota';

          newBarang.push({
            id: Date.now() + idx,
            tanggal: rowTgl,
            resi: rowResi,
            penerima: String(r.penerima || 'Tanpa Nama'),
            hp: String(r.hp || '-'),
            alamat: String(r.alamat || '-'),
            kurir: String(r.kurir || db.kurir[0]?.nama || 'Kurir Umum'),
            asal: String(r.asal || 'Pusat'),
            kategori: validKat,
            jumlah: Number(r.jumlah_kg || r.jumlah || 1),
            keterangan: String(r.keterangan || 'Import Excel'),
          });

          newPengiriman.push({
            resi: rowResi,
            status: 'Belum Terkirim',
            tanggal_terkirim: '',
            keterangan: 'Import Excel',
          });

          const rowJenis = String(r.jenis_cod || '').toUpperCase();
          if (rowJenis === 'COD' || rowJenis === 'DFOD') {
            newCod.push({
              id: Date.now() + idx + 500,
              tanggal: rowTgl,
              resi: rowResi,
              pengirim: String(r.asal || 'Pengirim'),
              jenis: rowJenis,
              nilai: Number(r.nilai_cod || 0),
              status_bayar: 'Belum Dibayar',
              keterangan: 'Import Excel',
            });
          }

          added++;
        });

        if (added > 0) {
          onUpdateDB((prev) => ({
            ...prev,
            barang_masuk: [...newBarang.reverse(), ...prev.barang_masuk],
            pengiriman: [...newPengiriman.reverse(), ...prev.pengiriman],
            transaksi_cod_dfod: [...newCod.reverse(), ...prev.transaksi_cod_dfod],
          }));
        }

        onToast(`Import selesai: ${added} berhasil, ${skipped} dilewati (duplikat/kosong).`);
      } catch {
        onToast('Gagal membaca file Excel/CSV. Pastikan format sesuai template.', 'danger');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const filteredItems = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    return db.barang_masuk.filter((b) => {
      const matchQ =
        !q || b.resi.toLowerCase().includes(q) || b.penerima.toLowerCase().includes(q);
      const matchTgl = !filterTanggal || b.tanggal === filterTanggal;
      const matchKurir = !filterKurir || b.kurir === filterKurir;
      const matchKat = !filterKategori || b.kategori === filterKategori;
      return matchQ && matchTgl && matchKurir && matchKat;
    });
  }, [db.barang_masuk, filterSearch, filterTanggal, filterKurir, filterKategori]);

  const resetFilters = () => {
    setFilterSearch('');
    setFilterTanggal('');
    setFilterKurir('');
    setFilterKategori('');
  };

  return (
    <div className="space-y-5">
      {/* Main Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        {/* Header & Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">Input &amp; Data Barang Masuk</h2>
            <p className="text-xs text-slate-500">
              Catat resi baru, scan barcode/QR lewat kamera, atau import massal dari file Excel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#14161B] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan Barcode / QR</span>
            </button>

            <label className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Import Excel</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportExcel}
              />
            </label>

            <button
              type="button"
              onClick={downloadTemplateExcel}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Template Excel</span>
            </button>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mt-5 pb-6 border-b border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Masuk *
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Resi / AWB *
              </label>
              <div className="flex">
                <input
                  type="text"
                  value={resi}
                  onChange={(e) => setResi(e.target.value.toUpperCase())}
                  placeholder="LP123456789"
                  required
                  className="w-full px-3 py-2 text-sm font-mono font-semibold uppercase bg-white border border-slate-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
                />
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  title="Scan Kamera"
                  className="px-3 bg-[#14161B] hover:bg-slate-800 text-white rounded-r-lg transition-colors cursor-pointer shrink-0"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Penerima *
              </label>
              <input
                type="text"
                value={penerima}
                onChange={(e) => setPenerima(e.target.value)}
                placeholder="Nama lengkap penerima"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor HP Penerima *
              </label>
              <input
                type="text"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
                placeholder="0812xxxxxxxx"
                required
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Penerima *
              </label>
              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Jalan, Kelurahan, Kecamatan"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kurir *
              </label>
              <select
                value={kurir}
                onChange={(e) => setKurir(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              >
                {db.kurir.map((k) => (
                  <option key={k.id} value={k.nama}>
                    {k.nama} ({k.wilayah})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asal Barang *
              </label>
              <input
                type="text"
                value={asal}
                onChange={(e) => setAsal(e.target.value)}
                placeholder="Contoh: Jakarta / CGK"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Barang *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as KategoriBarang)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              >
                <option value="Kurir Scan">1. Kurir Scan</option>
                <option value="Kota">2. Kota</option>
                <option value="Terusan">3. Terusan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah (Kg) *
              </label>
              <input
                type="number"
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                min="0.1"
                step="0.1"
                required
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Layanan Tagihan
              </label>
              <select
                value={jenisCod}
                onChange={(e) => {
                  const v = e.target.value as 'NON-COD' | 'COD' | 'DFOD';
                  setJenisCod(v);
                  if (v === 'NON-COD') setNilaiCod('');
                }}
                disabled={editId !== null}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24] disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="NON-COD">REGULER (Non-COD)</option>
                <option value="COD">COD (Cash On Delivery)</option>
                <option value="DFOD">DFOD (Delivery Fee On Delivery)</option>
              </select>
            </div>

            {(jenisCod === 'COD' || jenisCod === 'DFOD') && (
              <div>
                <label className="block text-xs font-semibold text-[#D91B24] mb-1">
                  Nilai Tagihan COD/DFOD (Rp)
                </label>
                <input
                  type="number"
                  value={nilaiCod}
                  onChange={(e) => setNilaiCod(e.target.value)}
                  placeholder="0"
                  min="0"
                  disabled={editId !== null}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24] disabled:bg-slate-50"
                />
              </div>
            )}

            <div className={jenisCod === 'NON-COD' ? 'sm:col-span-2 lg:col-span-4' : 'sm:col-span-2 lg:col-span-3'}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keterangan
              </label>
              <input
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan tambahan (opsional)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D91B24]/20 focus:border-[#D91B24]"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            {editId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Batal Edit
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#D91B24] hover:bg-[#B0141C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editId !== null ? 'Update Data Resi' : 'Simpan Barang Masuk'}</span>
            </button>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              placeholder="Cari Nomor Resi / Penerima..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
            />
          </div>

          <input
            type="date"
            value={filterTanggal}
            onChange={(e) => setFilterTanggal(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          />

          <select
            value={filterKurir}
            onChange={(e) => setFilterKurir(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Kurir</option>
            {db.kurir.map((k) => (
              <option key={k.id} value={k.nama}>
                {k.nama}
              </option>
            ))}
          </select>

          <select
            value={filterKategori}
            onChange={(e) => setFilterKategori(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#D91B24]"
          >
            <option value="">Semua Kategori</option>
            <option value="Kurir Scan">Kurir Scan</option>
            <option value="Kota">Kota</option>
            <option value="Terusan">Terusan</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        </div>

        {/* Data Table */}
        <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14161B] text-white text-[11px] font-semibold tracking-wide">
                <th className="py-3 px-3 whitespace-nowrap">No</th>
                <th className="py-3 px-3 whitespace-nowrap">Tgl Masuk</th>
                <th className="py-3 px-3 whitespace-nowrap">No. Resi / AWB</th>
                <th className="py-3 px-3 whitespace-nowrap">Penerima &amp; HP</th>
                <th className="py-3 px-3 whitespace-nowrap">Alamat</th>
                <th className="py-3 px-3 whitespace-nowrap">Kurir</th>
                <th className="py-3 px-3 whitespace-nowrap">Asal</th>
                <th className="py-3 px-3 whitespace-nowrap">Kategori</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Jml (Kg)</th>
                <th className="py-3 px-3 whitespace-nowrap">Layanan</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 px-4 text-center text-slate-500">
                    Tidak ada data barang masuk yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const cod = db.transaksi_cod_dfod.find((t) => t.resi === item.resi);
                  const katColor =
                    item.kategori === 'Kota'
                      ? 'text-[#D91B24] font-semibold'
                      : item.kategori === 'Kurir Scan'
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 font-semibold';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap text-slate-700">
                        {item.tanggal}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#D91B24] whitespace-nowrap">
                        {item.resi}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{item.penerima}</div>
                        <div className="text-[11px] font-mono text-slate-500">{item.hp}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[200px]">
                        <div className="truncate" title={item.alamat}>
                          {item.alamat}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{item.kurir}</td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{item.asal}</td>
                      <td className={`py-2.5 px-3 whitespace-nowrap ${katColor}`}>
                        {item.kategori}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-800 whitespace-nowrap">
                        {item.jumlah} Kg
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {cod ? (
                          <span className="font-mono font-semibold text-amber-800">
                            {cod.jenis} · {formatRupiah(cod.nilai)}
                          </span>
                        ) : (
                          <span className="text-slate-500">Reguler</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            title="Edit data"
                            className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Hapus data"
                            className="p-1.5 rounded-md border border-red-200 hover:bg-red-50 text-[#D91B24] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Barcode / QR Scanner Modal */}
      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={(code) => {
          setResi(code);
          onToast(`Resi berhasil discan: ${code}`);
        }}
        onScanError={(msg) => onToast(msg, 'danger')}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Hapus Data Barang Masuk"
        description={`Yakin ingin menghapus resi ${deleteTarget?.resi || ''}? Data status pengiriman, transaksi COD/DFOD, dan pembayaran yang terhubung dengan resi ini juga akan ikut dihapus.`}
        confirmLabel="Ya, Hapus Resi"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
