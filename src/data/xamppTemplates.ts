export const FOLDER_TREE = `rekapan_lion_parcel/
├── index.php                     # Frontend & UI Utama
├── config/
│   └── koneksi.php               # Koneksi PDO MySQL & Session
├── api/
│   └── proses_api.php            # Backend CRUD & Validasi Resi Unik
├── database/
│   └── database_lion_parcel.sql  # File SQL Siap Import
└── backup/                       # Folder Penyimpanan Backup`;

export const SQL_SCHEMA_CODE = `-- DATABASE: db_lion_parcel
CREATE DATABASE IF NOT EXISTS db_lion_parcel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_lion_parcel;

-- 1. Tabel Users (Password Hashing Bcrypt)
CREATE TABLE users (
    id_user INT AUTO_INCREMENT PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('DIREKTUR','ADMIN','KURIR') NOT NULL DEFAULT 'KURIR',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Wilayah
CREATE TABLE wilayah (
    id_wilayah INT AUTO_INCREMENT PRIMARY KEY,
    nama_wilayah VARCHAR(100) NOT NULL,
    kategori_wilayah ENUM('Kurir Scan','Kota','Terusan') NOT NULL
);

-- 3. Tabel Kurir
CREATE TABLE kurir (
    id_kurir INT AUTO_INCREMENT PRIMARY KEY,
    nama_kurir VARCHAR(100) NOT NULL,
    no_hp VARCHAR(20),
    id_wilayah INT,
    FOREIGN KEY (id_wilayah) REFERENCES wilayah(id_wilayah) ON DELETE SET NULL
);

-- 4. Tabel Barang Masuk (Nomor Resi Unik)
CREATE TABLE barang_masuk (
    id_barang INT AUTO_INCREMENT PRIMARY KEY,
    tanggal_masuk DATE NOT NULL,
    no_resi VARCHAR(50) NOT NULL UNIQUE,
    nama_penerima VARCHAR(100) NOT NULL,
    no_hp_penerima VARCHAR(25) NOT NULL,
    alamat_penerima TEXT NOT NULL,
    id_kurir INT NOT NULL,
    asal_barang VARCHAR(100) NOT NULL,
    kategori_barang ENUM('Kurir Scan','Kota','Terusan') NOT NULL,
    jumlah_barang DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    keterangan TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_kurir) REFERENCES kurir(id_kurir) ON UPDATE CASCADE
);

-- 5. Tabel Pengiriman (Relasi ke Nomor Resi)
CREATE TABLE pengiriman (
    id_pengiriman INT AUTO_INCREMENT PRIMARY KEY,
    no_resi VARCHAR(50) NOT NULL UNIQUE,
    status_pengiriman ENUM('Belum Terkirim','Terkirim','Gagal Antar','Retur') NOT NULL DEFAULT 'Belum Terkirim',
    tanggal_terkirim DATE NULL,
    keterangan TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (no_resi) REFERENCES barang_masuk(no_resi) ON DELETE CASCADE ON UPDATE CASCADE
);

-- 6. Tabel Transaksi COD & DFOD
CREATE TABLE transaksi_cod_dfod (
    id_transaksi INT AUTO_INCREMENT PRIMARY KEY,
    tanggal_transaksi DATE NOT NULL,
    no_resi VARCHAR(50) NOT NULL UNIQUE,
    nama_pengirim VARCHAR(100) NOT NULL,
    jenis_transaksi ENUM('COD','DFOD') NOT NULL,
    nilai_tagihan DECIMAL(15,2) NOT NULL DEFAULT 0,
    status_pembayaran ENUM('Belum Dibayar','Dalam Proses','Sudah Dibayar') NOT NULL DEFAULT 'Belum Dibayar',
    keterangan TEXT,
    FOREIGN KEY (no_resi) REFERENCES barang_masuk(no_resi) ON DELETE CASCADE ON UPDATE CASCADE
);

-- 7. Tabel Pembayaran COD & DFOD
CREATE TABLE pembayaran (
    id_pembayaran INT AUTO_INCREMENT PRIMARY KEY,
    tanggal_pembayaran DATE NOT NULL,
    no_resi VARCHAR(50) NOT NULL,
    jumlah_pembayaran DECIMAL(15,2) NOT NULL,
    metode_pembayaran ENUM('STOR','CASH','TRANSFER') NOT NULL,
    petugas_penerima VARCHAR(100) NOT NULL,
    nomor_bukti VARCHAR(100) NOT NULL,
    keterangan TEXT,
    FOREIGN KEY (no_resi) REFERENCES transaksi_cod_dfod(no_resi) ON DELETE CASCADE ON UPDATE CASCADE
);

-- 8. Tabel Log Laporan
CREATE TABLE laporan (
    id_laporan INT AUTO_INCREMENT PRIMARY KEY,
    jenis_laporan VARCHAR(50) NOT NULL,
    periode_awal DATE,
    periode_akhir DATE,
    dicetak_oleh VARCHAR(100),
    waktu_cetak TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Akun Default (Password: admin123)
INSERT INTO users (nama_lengkap, username, password, role) VALUES
('Direktur Utama', 'direktur', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DIREKTUR'),
('Administrator Utama', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ADMIN'),
('Kurir Lapangan', 'kurir', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'KURIR');`;

export const PHP_BACKEND_CODE = `<?php
// config/koneksi.php & api/proses_api.php
session_start();
header('Content-Type: application/json');

$host = "localhost";
$db   = "db_lion_parcel";
$user = "root";
$pass = "";

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Koneksi DB Gagal: " . $e->getMessage()]);
    exit;
}

$action = $_POST['action'] ?? $_GET['action'] ?? '';

if ($action === 'tambah_barang_masuk') {
    $no_resi = strtoupper(trim($_POST['no_resi']));
    // Validasi Nomor Resi Unik
    $cek = $pdo->prepare("SELECT COUNT(*) FROM barang_masuk WHERE no_resi = ?");
    $cek->execute([$no_resi]);
    if ($cek->fetchColumn() > 0) {
        echo json_encode(["status" => "error", "message" => "Nomor Resi $no_resi sudah terdaftar!"]);
        exit;
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("INSERT INTO barang_masuk (tanggal_masuk, no_resi, nama_penerima, no_hp_penerima, alamat_penerima, id_kurir, asal_barang, kategori_barang, jumlah_barang, keterangan) VALUES (?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $_POST['tanggal_masuk'], $no_resi, $_POST['nama_penerima'], $_POST['no_hp_penerima'],
            $_POST['alamat_penerima'], $_POST['id_kurir'], $_POST['asal_barang'],
            $_POST['kategori_barang'], $_POST['jumlah_barang'], $_POST['keterangan']
        ]);

        // Otomatis buat status pengiriman awal
        $stmtKirim = $pdo->prepare("INSERT INTO pengiriman (no_resi, status_pengiriman) VALUES (?, 'Belum Terkirim')");
        $stmtKirim->execute([$no_resi]);

        $pdo->commit();
        echo json_encode(["status" => "success", "message" => "Barang masuk berhasil disimpan"]);
    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
}
?>`;
