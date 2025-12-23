# Shift Log System 📋

> **Solusi Digital untuk Operasional Bisnis Berbasis Shift**

**Shift Log** adalah aplikasi web modern yang dirancang khusus untuk UMKM dan bisnis yang memiliki sistem kerja shift (seperti warung, laundry, cafe, atau retail). Aplikasi ini mengubah proses *handover* (operan shift) yang manual dan berantakan menjadi sistem digital yang rapi, transparan, dan aman.

![Shift Log Preview](https://images.unsplash.com/photo-1556742049-0cfed4f7a07d?auto=format&fit=crop&q=80&w=1000)

## 🌟 Masalah & Solusi

**Masalah:**
- 📝 Catatan operan shift sering hilang atau sulit dibaca.
- 💸 Selisih uang kas sulit dilacak siapa penanggungjawabnya.
- 📸 Bukti fisik (foto laci/stok) tercecer di grup WhatsApp.
- 🔒 Data bisnis tercampur dengan chat pribadi.

**Solusi Shift Log:**
- ✅ **Laporan Terstruktur**: Input uang kas, foto bukti, dan catatan dalam satu formulir rapi.
- ✅ **Organisasi & Karyawan**: Sistem login berbasis "Kode Bisnis" yang memisahkan data antar cabang/toko.
- ✅ **Keamanan Data**: Setiap karyawan punya akun sendiri, dan data tersimpan aman di cloud.
- ✅ **Mobile First**: Desain yang optimal untuk penggunaan di HP karyawan.

---

## 🚀 Fitur Utama

- **🏢 Multi-Organization Support**: Satu aplikasi bisa digunakan banyak bisnis berbeda dengan sistem `slug` (Kode Bisnis) yang unik.
- **👥 Role-Based Access**:
  - **Owner**: Bisa mendaftarkan toko baru dan menambah karyawan.
  - **Employee**: Hanya bisa login dan membuat laporan shift.
- **💰 Cash Audit Log**: Input nominal uang kas beserta bukti foto wajib (integrasi kamera HP).
- **📝 Handover Notes**: Catatan operasional untuk shift berikutnya.
- **🛡️ Row Level Security (RLS)**: Data gaji/laporan terisolasi, karyawan toko A tidak bisa melihat data toko B.
- **🇮🇩 Format Rupiah Otomatis**: Input nominal uang yang ramah pengguna Indonesia (e.g., `1.000.000`).

---

## 🛠️ Teknologi

Dibuat dengan stack teknologi modern untuk performa dan kemudahan pengembangan:

- **Frontend**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/) (TypeScript)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Backend / Database**: [Supabase](https://supabase.com/) (PostgreSQL + Auth)
- **Image Storage**: [Cloudinary](https://cloudinary.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 📦 Cara Install & Menjalankan

Ikuti langkah ini untuk menjalankan project di komputer lokal Anda.

### 1. Clone Repository

```bash
git clone https://github.com/username/shift-log-system.git
cd shift-log-system
```

### 2. Install Dependencies

```bash
npm install
# atau
bun install
```

### 3. Setup Environment Variables

Buat file `.env` di root folder dan isi dengan konfigurasi Supabase & Cloudinary Anda:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_CLOUDINARY_CLOUD_NAME=your_cloudinary_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_upload_preset
```

### 4. Setup Database (Supabase)

Copy isi file `schema.sql` dan jalankan di **SQL Editor** pada dashboard Supabase Anda. Script ini akan:
- Membuat tabel `organizations`, `profiles`, dan `shift_logs`.
- Mengatur relasi (Foreign Keys).
- Mengaktifkan **Row Level Security (RLS)** dan Policy yang aman.

### 5. Jalankan Aplikasi

```bash
npm run dev
# atau
bun run dev
```

Buka `http://localhost:5173` di browser Anda.

---

## 📖 Cara Penggunaan

### Untuk Pemilik Bisnis (Owner)
1. Buka aplikasi, pilih **"Register New Business"**.
2. Isi Nama Bisnis dan **Kode Bisnis** (ini akan jadi ID login tim).
3. Setelah masuk, Anda bisa mendaftarkan karyawan baru melalui tombol **(+)** di pojok kanan atas.

### Untuk Karyawan
1. Buka aplikasi.
2. Masukkan **Kode Bisnis**, **Username**, dan **Password** yang diberikan Owner.
3. Klik tombol **Login**.
4. Isi laporan shift (Uang Kas + Foto) dan klik **Submit Report**.

---

## 🔒 Security Note

Aplikasi ini menggunakan sistem keamanan **RLS (Row Level Security)** dari PostgreSQL. Ini memastikan bahwa meskipun aplikasi diakses via public client, user HANYA bisa mengakses data milik organisasi mereka sendiri.

---

Built with ❤️ for Indonesian UMKM.
