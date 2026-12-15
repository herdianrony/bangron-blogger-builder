# Bangron Blogger Builder

Alat bantu sederhana untuk membuat, mengecek, melihat tampilan sementara, dan membungkus template **Blogger XML** sebelum di-upload ke Blogger.

---

## 1. Menjalankan Aplikasi Web (Studio)

```bash
npm install
npm run dev
```

Setelah berjalan, buka alamat yang muncul di terminal (port `3000`).

---

## 2. Cara Pakai di Web Studio

Ikuti 4 langkah mudah ini:

1. **Pilih atau Impor Template**
   - Gunakan menu **Preset** untuk mencoba template bawaan (*Minimal Journal* atau *Editorial Magazine Grid*), atau klik **Import XML** untuk membuka file template `.xml` yang sudah Anda punya.

2. **Edit Bagian Template (Tab `Builder`)**
   - **Metadata & Head**: Atur nama template, penulis, versi layout Blogger (`v3` disarankan), dan tag tambahan di `<head>`.
   - **Skin & Variables**: Tambah atau ubah warna/ukuran melalui daftar `<Variable/>`, lalu tulis CSS Anda di bawahnya. Gunakan `$(nama_variabel)` di dalam CSS agar warnanya bisa diatur dari Blogger Theme Designer.
   - **Component Library**: Klik untuk menyisipkan komponen siap pakai (menu navigasi, daftar label, breadcrumb, meta penulis, atau tag SEO) tanpa takut ID bentrok.
   - **Layout Sections & Widgets**: Tambah bagian halaman (`header`, `main`, `sidebar`, `footer`) beserta widget dan kode HTML/Blogger di dalamnya.

3. **Lihat Tampilan & Cek Error (Tab `Preview` & `Validator`)**
   - Buka **Preview** untuk melihat hasil desain memakai data blog contoh. Anda bisa mengganti ukuran layar (*Desktop / Tablet / Mobile*), judul blog contoh, dan tampilan halaman depan atau halaman artikel.
   - Buka **Validator** untuk memastikan tidak ada tag XML yang lupa ditutup, ID yang ganda, atau aturan Blogger yang terlewat.

4. **Unduh Template Siap Pakai (Tab `Package` / Tombol `Export XML`)**
   - Centang opsi **Minify CSS** jika ingin ukuran file lebih kecil.
   - Klik **Download Theme (.xml)** atau **Export XML** di kanan atas, lalu upload file `.xml` tersebut ke menu **Tema → Pulihkan** di dashboard Blogger Anda.

---

## 3. Cara Pakai lewat Terminal (CLI)

Jika Anda lebih suka mengedit kode lewat text editor (seperti VS Code) dengan file terpisah per bagian, gunakan perintah CLI berikut:

### Membuat proyek template baru
```bash
npm run bangron -- init tema-saya
```
Perintah ini akan membuat folder `tema-saya` berisi file terpisah:
- `theme.config.json` — pengaturan nama tema dan urutan section
- `src/head.html` — tag tambahan di `<head>`
- `src/variables.json` — daftar variabel warna, font, atau ukuran
- `src/skin.css` — kode CSS utama
- `src/sections/*.xml` — file section terpisah (`header.xml`, `main.xml`, `footer.xml`)

### Menggabungkan file menjadi 1 template XML
Masuk ke folder proyek (`tema-saya`), lalu jalankan:
```bash
node ../bin/bangron.mjs build
```
Tambahkan `--minify` jika ingin CSS dikompresi:
```bash
node ../bin/bangron.mjs build --minify
```
Hasil akhirnya tersimpan di `dist/theme.xml`.

### Mengubah hasil ekspor Web Studio menjadi XML lewat CLI
Jika Anda mengunduh file `.bangron.json` dari tab **Package**, jalankan:
```bash
npm run bangron -- build --bundle nama-tema.bangron.json --minify
```

### Mengecek file XML dari terminal
```bash
npm run bangron -- validate dist/theme.xml
```

---

## 4. Tips Agar Upload ke Blogger Berhasil

- Pastikan setiap `<b:section>` dan `<b:widget>` memiliki `id` yang berbeda (tidak boleh ada yang sama).
- Wajib ada minimal satu `<b:skin>` di dalam `<head>` dan satu `<b:section>` di dalam `<body>`.
- Setiap tag pembuka seperti `<b:if>`, `<b:loop>`, `<b:widget>`, dan `<b:includable>` harus punya tag penutup yang sesuai.
- Cek tab **Validator** sebelum mengunduh file `.xml` final.
