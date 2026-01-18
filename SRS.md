# Software Requirements Specification (SRS)
# Save and Safe Together

## 1. Pendahuluan

### 1.1 Tujuan
Dokumen ini bertujuan untuk mendefinisikan secara rinci spesifikasi kebutuhan perangkat lunak untuk aplikasi **Save and Safe Together**. Dokumen ini menjadi acuan utama bagi tim pengembang, desainer, dan penguji dalam membangun sistem pengelolaan tabungan bersama yang transparan, aman, dan mudah digunakan.

### 1.2 Lingkup Masalah
Sistem ini dirancang untuk mengatasi masalah ketidaktransparanan dan inefisiensi dalam pengelolaan arisan atau tabungan komunitas konvensional. Cakupan sistem meliputi:
*   **Manajemen Identitas**: Pendaftaran dan verifikasi pengguna yang aman.
*   **Manajemen Keuangan Grup**: Pembuatan grup, pengaturan target, dan pelacakan saldo real-time.
*   **Pencatatan Transaksi**: Mekanisme setor dana dengan bukti digital yang wajib diverifikasi.
*   **Distribusi Dana**: Alur penarikan dana yang terkontrol dan tercatat.
*   **Interaksi Sosial**: Fitur pertemanan dan notifikasi untuk meningkatkan keterlibatan anggota.

### 1.3 Definisi dan Istilah
*   **Admin Grup**: Pengguna yang membuat grup dan bertanggung jawab memverifikasi transaksi.
*   **Anggota**: Pengguna yang bergabung dalam grup untuk menabung.
*   **Kontribusi/Setoran**: Dana yang disetorkan oleh anggota ke dalam grup.
*   **Distribusi/Penarikan**: Pencairan dana dari grup ke anggota yang berhak.

---

## 2. Deskripsi Umum

### 2.1 Perspektif Produk
Save and Safe Together adalah aplikasi *mobile native* (Android/iOS) yang dibangun di atas kerangka kerja **React Native (Expo)**. Sistem ini menggunakan arsitektur **Serverless** dengan **Supabase** sebagai penyedia Backend-as-a-Service (BaaS) untuk menangani database, otentikasi, dan penyimpanan media.

### 2.2 Karakteristik Pengguna
| Peran | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Pengguna Tamu** | Belum login | Registrasi, Login, Lupa Password. |
| **Anggota (Member)** | Sudah login | Gabung grup, setor dana, lihat riwayat, kelola profil, tambah teman. |
| **Admin Grup** | Pembuat grup | Edit info grup, verifikasi setoran, undang anggota, kick anggota, ajukan penarikan. |

---

## 3. Kebutuhan Fungsional

### 3.1 Struktur Navigasi (Navigation Hierarchy)
Aplikasi menggunakan **Custom Bottom Navigation** dengan desain *Glassmorphism* yang modern.
*   **Menu Utama (Bottom Bar)**:
    1.  **Beranda (Dashboard)**: Statistik saldo total, daftar grup aktif, grafik perkembangan tabungan.
    2.  **Teman (Social)**: Daftar teman, pencarian pengguna, permintaan pertemanan (masuk/keluar).
    3.  **Profil (Profile)**: Edit profil, ganti password, manajemen metode pembayaran, logout.
*   **Floating Action Button (FAB)**:
    *   Menu cepat yang selalu dapat diakses untuk aksi utama: **Buat Grup**, **Gabung Grup**, dan **Scan QR**.

### 3.2 Modul Autentikasi dan Manjemen Akun
Fitur ini menjamin keamanan akses pengguna ke dalam sistem.

#### 3.2.1 Registrasi & Login
*   **Mekanisme**: Menggunakan Email dan OTP (One Time Password) 6 digit. Tidak menggunakan password statis untuk login awal (Magic Link/OTP flow) namun mendukung password untuk login reguler demi keamanan.
*   **Validasi Input**:
    *   Email harus format valid (regex).
    *   Nama lengkap minimal 3 karakter.
*   **Skenario Gagal**:
    *   Jika email sudah terdaftar saat registrasi -> Tampilkan pesan error.
    *   Jika OTP salah/kadaluwarsa -> Minta user kirim ulang OTP (batas waktu 60 detik).

#### 3.2.2 Manajemen Profil
*   **Avatar**: Pengguna dapat mengunggah foto (JPG/PNG, maks 2MB). Gambar dikompresi otomatis sebelum diunggah ke Supabase Storage.
*   **Data Personal**: Nama, Username (unik), Tanggal Lahir, Gender.
*   **Metode Pembayaran**: Pengguna menyimpan nomor rekening/e-wallet (Bank BCA, GoPay, OVO, dll) untuk keperluan penerimaan dana.

### 3.3 Modul Manajemen Grup
Modul inti untuk mengelola aktivitas komunitas.

#### 3.3.1 Pembuatan Grup (`create-group`)
*   **Input Data**:
    *   *Judul Grup*: Wajib, maks 50 karakter.
    *   *Deskripsi*: Opsional.
    *   *Target Dana*: Wajib, numerik > 0.
    *   *Deadline*: Tanggal target tercapai.
*   **Proses**: Admin otomatis menjadi anggota pertama dengan role `admin`. Kode unik grup (6 karakter alfanumerik) dihasilkan otomatis.

#### 3.3.2 Bergabung ke Grup (`join-group`)
*   **Via Kode**: Input kode unik grup -> Request status `pending`.
*   **Via QR Code**: Scan QR grup -> Request status `pending`.
*   **Via Undangan**: Admin mengundang teman -> User terima notifikasi -> User Accept/Decline.
*   **Validasi**: User tidak bisa gabung jika sudah menjadi anggota grup tersebut.

### 3.4 Modul Transaksi Keuangan
Modul ini menangani aliran dana masuk (setoran) dan keluar (penarikan).

#### 3.4.1 Setoran Dana (Contribution)
*   **Aktor**: Anggota Grup.
*   **Input**:
    *   *Nominal*: Harus > Rp 10.000 (batas minimum configurable).
    *   *Bukti Transfer*: **Wajib** upload foto.
*   **Flow**:
    1.  User submit data.
    2.  Data masuk tabel `contributions` status `pending`.
    3.  Notifikasi dikirim ke Admin Grup ("Setoran Baru menunggu verifikasi").

#### 3.4.2 Verifikasi Setoran
*   **Aktor**: Admin Grup.
*   **Aksi**:
    *   **Terima (Approve)**:
        *   Sistem mengubah status `pending` -> `approved`.
        *   Trigger DB menambahkan nominal ke `groups.current_amount`.
        *   Notifikasi dikirim ke penyetor ("Setoran diterima").
    *   **Tolak (Reject)**:
        *   Admin wajib mengisi alasan penolakan.
        *   Status berubah `pending` -> `rejected`.
        *   Notifikasi dikirim ke penyetor ("Setoran ditolak: [Alasan]").

#### 3.4.3 Distribusi / Penarikan (Withdrawal)
*   **Syarat**: Saldo di grup (`current_amount`) mencukupi untuk nominal penarikan.
*   **Flow**:
    1.  Admin pilih anggota penerima dan nominal.
    2.  Sistem validasi saldo grup >= nominal.
    3.  Admin upload bukti transfer pencairan ke anggota tersebut.
    4.  Status penarikan `pending_confirmation`.
    5.  Anggota penerima mendapat notifikasi.
    6.  Anggota "Konfirmasi Terima" di aplikasi.
    7.  Status penarikan `completed`, Saldo grup berkurang (via Trigger DB).

### 3.5 Modul Sosial dan Notifikasi
*   **Friendship System**:
    *   User A kirim request ke User B.
    *   User B terima -> Status `accepted`.
    *   Hanya teman yang bisa diundang ke grup.
*   **Notifikasi Real-time**:
    *   Menggunakan Supabase Realtime untuk badge notifikasi dan update list tanpa refresh.

---

## 4. Kebutuhan Antarmuka (Interface Requirements)

### 4.1 Spesifikasi Layar (Screen Specifications)
Berikut adalah detail elemen antarmuka untuk halaman-halaman kunci:

#### 4.1.1 Dashboard (Beranda)
*   **Header**: Menampilkan Greeting ("Halo, [Nama]") dan Avatar User.
*   **Total Savings Card**: Kartu ringkasan total tabungan pengguna di semua grup.
*   **Group List**: Daftar kartu grup yang diikuti.
    *   *Elemen Kartu*: Judul Grup, Progress Bar (Dana Terkumpul vs Target), Role (Admin/Member).
    *   *Aksi*: Tap kartu untuk masuk ke Detail Grup.

#### 4.1.2 Detail Grup
*   **Header Info**: Judul, Deskripsi, Target, Deadline.
*   **Action Bar**:
    *   *Admin*: Tombol "Undang", "Edit", "Tarik Dana".
    *   *Member*: Tombol "Setor Dana".
*   **Tab View**:
    *   *Tab Riwayat*: Daftar log transaksi (Masuk/Keluar).
    *   *Tab Anggota*: Daftar avatar anggota & status kontribusi.

#### 4.1.3 Form Setor Dana
*   **Input Nominal**: Field numerik (Keyboard tipe numeric). Validasi minimal Rp 10.000.
*   **Upload Bukti**: Area tap-to-upload untuk ambil foto kamera atau galeri.
*   **Preview**: Menampilkan *thumbnail* gambar yang dipilih sebelum submit.
*   **Tombol Submit**: "Kirim Setoran" (Disabled jika input kosong).

---

## 5. Model Analisis (Analysis Models)

### 5.1 Diagram Transisi Status (State Transition Diagrams)

#### 5.1.1 Status Setoran (Contribution Lifecycle)
```mermaid
stateDiagram-v2
    [*] --> Pending: Member Upload
    Pending --> Approved: Admin Approve
    Pending --> Rejected: Admin Reject
    Rejected --> Pending: Member Re-upload
    Approved --> [*]
```

#### 5.1.2 Status Grup
```mermaid
stateDiagram-v2
    [*] --> Active: Grup Dibuat
    Active --> Completed: Target Tercapai/Deadline Habis
    Active --> Archived: Dihapus Admin
    Completed --> [*]
    Archived --> [*]
```

### 5.2 Detail Use Case (Formal)

#### Use Case: UC-01 Melakukan Setoran
| Atribut | Deskripsi |
| :--- | :--- |
| **Aktor** | Anggota Grup |
| **Pre-kondisi** | User sudah login dan tergabung dalam grup aktif. |
| **Pemicu** | User ingin membayar kewajiban arisan. |
| **Alur Utama** | 1. User buka Detail Grup.<br>2. Klik "Setor Dana".<br>3. Input Nominal & Upload Bukti.<br>4. Sistem validasi input.<br>5. Sistem simpan data (Pending).<br>6. Menampilkan pesan sukses. |
| **Alur Alternatif** | 4a. Input tidak valid -> Tampilkan pesan error.<br>4b. Gagal upload gambar -> Retry. |

#### Use Case: UC-02 Verifikasi Setoran
| Atribut | Deskripsi |
| :--- | :--- |
| **Aktor** | Admin Grup |
| **Pre-kondisi** | Ada setoran berstatus `pending`. |
| **Alur Utama** | 1. Admin terima notifikasi.<br>2. Buka daftar transaksi pending.<br>3. Cek foto bukti transfer.<br>4. Klik "Approve".<br>5. Sistem update status & saldo grup. |
| **Post-kondisi** | Saldo grup bertambah, status setoran `approved`. |

---

## 6. Kebutuhan Data (Database Schema)

### 6.1 Tabel Utama dan Relasi

| Tabel | Deskripsi | Kolom Kunci | Relasi |
| :--- | :--- | :--- | :--- |
| `profiles` | Data user detail | `id` (PK), `username`, `full_name`, `avatar_url` | 1-to-1 dengan `auth.users` |
| `groups` | Data grup arisan | `id`, `admin_id`, `target_amount`, `current_amount` | `admin_id` -> `profiles.id` |
| `group_members` | Anggota grup | `group_id`, `user_id`, `role`, `status` | Many-to-Many `profiles` & `groups` |
| `contributions` | Catatan setoran | `id`, `amount`, `proof_url`, `status` | `user_id`, `group_id` |
| `friendships` | Relasi pertemanan | `requester_id`, `receiver_id`, `status` | Self-referencing `profiles` |

### 6.2 Keamanan Data (RLS Policies)
*   **Tabel `contributions`**:
    *   *Select*: Hanya bisa dilihat oleh anggota grup yang sama.
    *   *Insert*: Hanya member grup tersebut.
    *   *Update*: Hanya Admin grup tersebut (untuk approve/reject).

---

## 7. Kebutuhan Non-Fungsional & Batasan

### 7.1 Atribut Kualitas
*   **Performa**:
    *   API response time < 200ms untuk read operations.
    *   Kompresi gambar client-side (max 500KB) untuk efisiensi upload.
*   **Keandalan**: Durabilitas data 99.9% (dijamin oleh Supabase/AWS).
*   **Keamanan**:
    *   Enkripsi SSL/TLS 1.2+ untuk semua transmisi data.
    *   Akses file bukti transfer menggunakan *Signed URLs* dengan masa berlaku terbatas (misal: 60 detik).

### 7.2 Batasan Sistem (System Constraints)
1.  **Konektivitas**: Aplikasi membutuhkan koneksi internet untuk sinkronisasi data (tidak mendukung full offline mode).
2.  **Platform**: Minimal Android 10 atau iOS 14.
3.  **Mata Uang**: Saat ini hanya mendukung mata uang IDR (Rupiah).

### 7.3 Asumsi dan Ketergantungan
*   Layanan Supabase tersedia dan operasional.
*   Pengguna memiliki perangkat smartphone dengan kamera yang berfungsi (untuk bukti transfer).
