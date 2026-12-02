import { LionParcelDB } from '../types';

export const DB_KEY = 'LION_PARCEL_DB_V2';

export function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function hashSimple(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(16);
}

export function formatRupiah(angka: number | string | undefined | null): string {
  return 'Rp ' + Number(angka || 0).toLocaleString('id-ID');
}

export function createDefaultDB(): LionParcelDB {
  const todayStr = getTodayStr();
  return {
    users: [
      { id: 1, nama: 'Hendra Wijaya (Direktur)', username: 'direktur', password: hashSimple('direktur123'), role: 'DIREKTUR' },
      { id: 2, nama: 'Administrator Utama', username: 'admin', password: hashSimple('admin123'), role: 'ADMIN' },
      { id: 3, nama: 'Ahmad Fauzi (Kurir)', username: 'kurir', password: hashSimple('kurir123'), role: 'KURIR' },
    ],
    kurir: [
      { id: 1, nama: 'Ahmad Fauzi', wilayah: 'Kota Pusat' },
      { id: 2, nama: 'Rizky Pratama', wilayah: 'Kota Selatan' },
      { id: 3, nama: 'Dedi Kurniawan', wilayah: 'Terusan Timur' },
      { id: 4, nama: 'Eko Saputra', wilayah: 'Kurir Scan Express' },
    ],
    barang_masuk: [
      {
        id: 1,
        tanggal: todayStr,
        resi: 'LP880192831',
        penerima: 'Andi Saputra',
        hp: '081234567890',
        alamat: 'Jl. Merdeka No. 12, Kota',
        kurir: 'Ahmad Fauzi',
        asal: 'Jakarta (CGK)',
        kategori: 'Kota',
        jumlah: 1,
        keterangan: 'Paket Elektronik',
      },
      {
        id: 2,
        tanggal: todayStr,
        resi: 'LP880192832',
        penerima: 'Rina Marlina',
        hp: '082198765432',
        alamat: 'Jl. Sudirman Blok B4',
        kurir: 'Eko Saputra',
        asal: 'Surabaya (SUB)',
        kategori: 'Kurir Scan',
        jumlah: 2,
        keterangan: 'Fashion / Pakaian',
      },
      {
        id: 3,
        tanggal: todayStr,
        resi: 'LP880192833',
        penerima: 'Bambang Pamungkas',
        hp: '085211223344',
        alamat: 'Desa Sukamaju KM 14',
        kurir: 'Dedi Kurniawan',
        asal: 'Bandung (BDO)',
        kategori: 'Terusan',
        jumlah: 1,
        keterangan: 'Sparepart Motor',
      },
      {
        id: 4,
        tanggal: todayStr,
        resi: 'LP880192834',
        penerima: 'Dewi Lestari',
        hp: '081344556677',
        alamat: 'Perum Griya Indah No. 8',
        kurir: 'Rizky Pratama',
        asal: 'Medan (KNO)',
        kategori: 'Kota',
        jumlah: 1,
        keterangan: 'Kosmetik',
      },
    ],
    pengiriman: [
      { resi: 'LP880192831', status: 'Terkirim', tanggal_terkirim: todayStr, keterangan: 'Diterima langsung oleh Andi' },
      { resi: 'LP880192832', status: 'Belum Terkirim', tanggal_terkirim: '', keterangan: 'Sedang dibawa kurir' },
      { resi: 'LP880192833', status: 'Belum Terkirim', tanggal_terkirim: '', keterangan: 'Menunggu jadwal rute terusan' },
      { resi: 'LP880192834', status: 'Terkirim', tanggal_terkirim: todayStr, keterangan: 'Diterima keluarga' },
    ],
    transaksi_cod_dfod: [
      {
        id: 1,
        tanggal: todayStr,
        resi: 'LP880192831',
        pengirim: 'Toko Gadget Jaya',
        jenis: 'COD',
        nilai: 450000,
        status_bayar: 'Sudah Dibayar',
        keterangan: 'Lunas Tunai',
      },
      {
        id: 2,
        tanggal: todayStr,
        resi: 'LP880192832',
        pengirim: 'Boutique Cantik',
        jenis: 'DFOD',
        nilai: 35000,
        status_bayar: 'Belum Dibayar',
        keterangan: 'Ongkir tujuan',
      },
      {
        id: 3,
        tanggal: todayStr,
        resi: 'LP880192834',
        pengirim: 'Glow Skin Official',
        jenis: 'COD',
        nilai: 275000,
        status_bayar: 'Dalam Proses',
        keterangan: 'Baru setor sebagian',
      },
    ],
    pembayaran: [
      {
        id: 1,
        tanggal: todayStr,
        resi: 'LP880192831',
        jumlah: 450000,
        metode: 'CASH',
        petugas: 'Siti Aminah (Kasir)',
        bukti: 'KW-001',
        keterangan: 'Setoran lunas dari Ahmad Fauzi',
      },
      {
        id: 2,
        tanggal: todayStr,
        resi: 'LP880192834',
        jumlah: 150000,
        metode: 'TRANSFER',
        petugas: 'Siti Aminah (Kasir)',
        bukti: 'TRF-9921',
        keterangan: 'Cicilan 1 via BCA',
      },
    ],
  };
}

export function loadDB(): LionParcelDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const fresh = createDefaultDB();
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as LionParcelDB;
    if (!parsed.users || !parsed.barang_masuk) {
      const fresh = createDefaultDB();
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    const fresh = createDefaultDB();
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    return fresh;
  }
}

export function saveDB(db: LionParcelDB): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function downloadTextFile(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
