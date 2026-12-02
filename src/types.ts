export type UserRole = 'DIREKTUR' | 'ADMIN' | 'KURIR';

export type KategoriBarang = 'Kurir Scan' | 'Kota' | 'Terusan';

export type StatusPengiriman = 'Belum Terkirim' | 'Terkirim' | 'Gagal Antar' | 'Retur';

export type JenisTransaksiCod = 'COD' | 'DFOD';

export type StatusPembayaran = 'Belum Dibayar' | 'Dalam Proses' | 'Sudah Dibayar';

export type MetodePembayaran = 'CASH' | 'TRANSFER' | 'STOR';

export type PageId =
  | 'dashboard'
  | 'barang-masuk'
  | 'pengiriman'
  | 'cod-dfod'
  | 'pembayaran'
  | 'laporan'
  | 'master-data'
  | 'xampp-setup';

export interface User {
  id: number;
  nama: string;
  username: string;
  password: string;
  role: UserRole;
}

export interface Kurir {
  id: number;
  nama: string;
  wilayah: string;
}

export interface BarangMasuk {
  id: number;
  tanggal: string;
  resi: string;
  penerima: string;
  hp: string;
  alamat: string;
  kurir: string;
  asal: string;
  kategori: KategoriBarang;
  jumlah: number;
  keterangan: string;
}

export interface Pengiriman {
  resi: string;
  status: StatusPengiriman;
  tanggal_terkirim: string;
  keterangan: string;
}

export interface TransaksiCodDfod {
  id: number;
  tanggal: string;
  resi: string;
  pengirim: string;
  jenis: JenisTransaksiCod;
  nilai: number;
  status_bayar: StatusPembayaran;
  keterangan: string;
}

export interface Pembayaran {
  id: number;
  tanggal: string;
  resi: string;
  jumlah: number;
  metode: MetodePembayaran;
  petugas: string;
  bukti: string;
  keterangan: string;
}

export interface LionParcelDB {
  users: User[];
  kurir: Kurir[];
  barang_masuk: BarangMasuk[];
  pengiriman: Pengiriman[];
  transaksi_cod_dfod: TransaksiCodDfod[];
  pembayaran: Pembayaran[];
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'danger' | 'info';
}
