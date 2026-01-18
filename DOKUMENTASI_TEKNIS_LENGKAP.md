# Dokumentasi Teknis Lengkap Aplikasi "Save and Safe Together"

Dokumen ini berisi rincian teknis mendalam mengenai arsitektur, kode, dan alur kerja aplikasi **Save and Safe Together**. Dokumen ini ditujukan untuk pengembang (developer) dan pemelihara sistem untuk memahami cara kerja internal aplikasi.

---

## 1. Arsitektur Aplikasi

Aplikasi dikembangkan menggunakan ekosistem **React Native** dengan **Expo Managed Workflow**, yang berfokus pada kemudahan pengembangan dan deployment multi-platform (Android & iOS).

### 1.1 Teknologi Inti (Tech Stack)
*   **Framework**: React Native (via Expo SDK 50+).
*   **Bahasa**: TypeScript (Strict typing).
*   **Routing**: Expo Router (v2/v3) - *File-based routing*.
*   **State Management**: React Context API (`AppContext`).
*   **Backend & Auth**: Supabase.
*   **Styling**: React Native StyleSheet & Linear Gradient.
*   **Local Storage**: `AsyncStorage` (untuk caching profil pengguna).

### 1.2 Pola Desain (Design Pattern)
Aplikasi menerapkan pola **Service-Oriented Architecture** di sisi klien:
*   **View Layer (`/app`)**: Hanya menangani rendering UI dan navigasi.
*   **Logic/Context Layer (`/context`)**: Menangani *global state* dan logika bisnis yang dibagi antar halaman.
*   **Service Layer (`/services`)**: Abstraksi komunikasi dengan Supabase. Komponen UI **tidak boleh** memanggil `supabase.from()` secara langsung, melainkan harus melalui fungsi di `services/`.

---

## 2. Struktur Direktori dan Kode

Berikut adalah penjelasan detail fungsi setiap direktori penting:

```
/
├── app/                  # ROTOR UTAMA (Semua file di sini adalah rute/halaman)
│   ├── (tabs)/           # Halaman dengan Bottom Tab Navigation
│   │   ├── _layout.tsx   # Konfigurasi Tab Bar (menggunakan CustomBottomNav)
│   │   ├── dashboard.tsx # Halaman Beranda
│   │   └── ...
│   ├── group/            # Rute dinamis untuk Grup
│   │   └── [id]/         # Folder dinamis (menangkap ID grup)
│   │       ├── index.tsx # Halaman Detail Grup
│   │       └── ...
│   ├── _layout.tsx       # Root Layout (Provider, Global Header, Stack Navigator)
│   └── index.tsx         # Entry point (Loading screen / Redirect logic)
│
├── components/           # REUSABLE UI
│   ├── CustomBottomNav.tsx  # Kustomisasi tampilan menu bawah
│   ├── GlassCard.tsx        # Kartu dengan efek transparan (tema visual utama)
│   ├── *Modal.tsx           # Berbagai komponen Modal (Pop-up)
│   └── ...
│
├── context/
│   └── AppContext.tsx    # JANTUNG APLIKASI (State management user, session, data)
│
├── services/             # API CALLS
│   ├── authService.ts    # Login, Register, Logout
│   ├── groupService.ts   # CRUD Group, Join, Withdraw
│   └── profileService.ts # Fetch user profile, update data
│
├── types/                # TYPESCRIPT DEFINITIONS
│   └── index.ts          # Interface global (User, Group, Transaction)
```

---

## 3. Alur Kerja Data (Data Flow)

### 3.1 Alur Autentikasi dan Sesi (`AppContext.tsx`)
1.  **Inisialisasi**: Saat aplikasi dibuka, `useEffect` di `AppContext` mendengarkan `supabase.auth.onAuthStateChange`.
2.  **Session Refresh**: Terdapat logika otomatis untuk memperbarui sesi (*refresh token*) jika masa berlaku token < 5 menit.
3.  **Profile Loading**:
    *   **Langkah 1 (Cepat)**: Mencoba `AsyncStorage.getItem('cached_user_profile')` untuk menampilkan data instan (Optimistic UI).
    *   **Langkah 2 (Akurat)**: Mengambil data terbaru dari tabel `profiles` di Supabase secara *background*. Jika berbeda, UI diperbarui dan cache disimpan ulang.
4.  **Global Data**: Setelah user login, `loadGroups`, `loadTransactions`, dan `loadFriendRequestCount` dipanggil otomatis untuk mengisi dashboard.

### 3.2 Alur Transaksi (Setor Dana)
1.  **User**: Membuka `ContributeModal` -> Input nilai -> Upload Bukti.
2.  **Service**: `contributionService.create()` dipanggil.
    *   Gambar diupload ke Supabase Storage bucket `transaction-proofs`.
    *   URL gambar diambil.
    *   Row baru disisipkan ke tabel `contributions` dengan status `pending`.
3.  **Admin Grup**: Menerima notifikasi atau melihat di `getAdminPendingTransactions()` (disaring di Context).
4.  **Verifikasi**: Admin menekan "Terima".
    *   Status di `contributions` berubah jadi `approved`.
    *   Trigger Database (SQL Function di Supabase) otomatis menambahkan `amount` ke `groups.current_amount`. *Ini menjamin konsistensi data.*

---

## 4. Komponen Kunci

### 4.1 `_layout.tsx` (Root Layout)
File ini adalah pengendali utama tampilan aplikasi (Wrapper).
*   **Global Header Logic**: Fungsi `getHeaderConfig()` menentukan judul dan warna header berdasarkan rute (`pathname`) yang sedang aktif.
    *   Contoh: Jika di `/scan-qr`, header menjadi gelap (`#111827`).
    *   Contoh: Jika di `/profile`, header mengikuti gradasi pink.
*   **Providers**: Membungkus aplikasi dengan `AppProvider` (Data) dan `AlertProvider` (Notifikasi Pop-up).

### 4.2 Sistem Modal
Aplikasi tidak menggunakan navigasi halaman untuk form-form kecil, melainkan menggunakan Modal untuk UX yang lebih cepat.
*   **Manajemen State**: State `isModalActive` di `AppContext` mungkin digunakan untuk menonaktifkan interaksi background saat modal terbuka.
*   Contoh Modal Kompleks: `WithdrawRequestModal` menangani input nominal, pemilihan anggota (dropdown), dan validasi saldo dalam satu tampilan pop-up.

### 4.3 Navigasi Tab Kustom (`CustomBottomNav.tsx`)
Menggantikan tab bar standar React Navigation.
*   Menggunakan komponen visual khusus dengan animasi atau bentuk unik (floating buttons, dll).
*   Menghubungkan rute `(tabs)/dashboard`, `(tabs)/social`, dll.

---

## 5. Integrasi Backend (Supabase)

### 5.1 Keamanan (Row Level Security - RLS)
Meskipun kode frontend ada di tangan user, keamanan dijamin di database:
*   **Profiles**: User hanya bisa edit profil sendiri.
*   **Groups**:
    *   `SELECT`: Member grup bisa melihat detail grup.
    *   `UPDATE`: Hanya admin grup (`admin_id` == `auth.uid()`) yang bisa ubah info grup.
*   **Contributions**:
    *   User biasa hanya bisa *Insert*.
    *   Hanya admin grup yang bisa *Update* status menjadi 'approved'.

### 5.2 Realtime Subscription
`AppContext` menggunakan WebSocket untuk mendengarkan perubahan:
*   Jika Admin menyetujui setoran di perangkat lain, saldo di dashboard User akan berubah secara *real-time* tanpa perlu refresh manual (diimplementasikan via `supabase.channel` di service/context).

---

## 6. Panduan Pengembangan Lanjutan

### Menambah Halaman Baru
1.  Buat file `.tsx` baru di dalam folder `app/`. Nama file langsung menjadi rute URL.
2.  Jika halaman butuh header, tambahkan logika `if/else` di `app/_layout.tsx` dalam fungsi `getHeaderConfig` jika ingin kustomisasi khusus.
3.  Gunakan `router.push('/nama-file')` untuk navigasi.

### Menambah Fitur Backend
1.  Buat tabel baru di Supabase Dashboard.
2.  Aktifkan RLS Policies.
3.  Generate TypeScript types (jika perlu).
4.  Buat file service baru di `services/namaFitur.ts`.
5.  Panggil dari komponen UI atau Context.
