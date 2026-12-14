# Panduan Alur Kerja Lengkap — SIM-Nilai PKL SMK v2.1

Disusun selaras dengan **Panduan Mata Pelajaran Praktik Kerja Lapangan (PKL) SMK Revisi 27/8/2026** serta 8 dokumen konsentrasi keahlian resmi (`DKV`, `AK`, `BANK`, `BD`, `FAR`, `MP`, `TKJ`, `TSM`).

---

## Ringkasan 4 Peran Pengguna

| Peran | Jalur Masuk | Kewenangan Utama |
| :--- | :--- | :--- |
| **1. Admin Sekolah (Administrator)** | `/login` (Email/Username + Password) | Mengatur identitas sekolah, Kop Surat, Logo Web, Pengaturan KKM default, API Key AI Gemini, mengelola akun Guru & Log Audit Sekolah (maks. 50 log auto-prune), mengelola **Database Induk** (plotting murid & multi-guru DUDI dengan pencarian cepat), **mengecek & mencetak semua akun Portal Murid & DUDI**, melakukan **Reset/Hapus Data tahun ajaran baru** (aman: Admin & pengaturan default tetap terjaga), dan memantau/mencetak seluruh data lintas guru. Catatan: Admin bertindak murni sebagai Administrator (tidak masuk daftar pilihan Guru Pembimbing). |
| **2. Guru Pembimbing PKL** | `/login` (Email/Username + Password) | Mengelola Profil & TTD Digital, Mitra DUDI & Magic Link/PIN, Rubric Builder 4 TP (12/8 indikator), Generator Modul 6 Bulan, Murid & Penempatan TRS, memeriksa Tugas/Job Sheet Murid, menilai TP Guru (TP 3 & TP 4), Generator Deskripsi Lokal/AI, Finalisasi Rapor, dan Cetak PDF / Word (`.doc`). |
| **3. Instruktur Dunia Kerja (DUDI)** | `/dudi/<token>` (Magic Link + PIN 6-Digit) | Menilai TP Teknis DUDI (TP 1 & TP 2) untuk murid yang ditempatkan di DUDI miliknya menggunakan lembar observasi biner `Ya (1)` / `Tidak (0)` tanpa perlu membuat akun. |
| **4. Murid Peserta PKL** | `/murid` (NIS + PIN 6-Digit dari Guru) | Melihat penempatan DUDI, target 4 TP, Modul Ajar & Job Sheet (tanpa kunci jawaban), mengisi **Tugas & Lembar Kerja Panduan 2026** (Job Sheet TP DUDI, Asesmen Mandiri B/S, Jurnal Refleksi, Observasi Alur Bisnis & Wirausaha) + **Jurnal Harian PKL**, serta mengekspor hasilnya ke **PDF A4 & Word (`.doc`)**. |

---

## A. Alur Kerja Admin Sekolah (Dari Awal Setup)

1. **Masuk & Atur Profil Saya (`/dashboard/profile`)**
   - Login melalui `/login` memakai **Email Sekolah** atau **Username**.
   - Buka menu **Profil Saya** untuk mengganti foto profil, menetapkan `username` alternatif, memperbarui password, serta mengisi **Tanda Tangan Digital** (gambar langsung atau unggah PNG/JPG/WEBP) untuk keperluan administrasi sekolah.
2. **Lengkapi Pengaturan Sekolah (`/dashboard/admin/system-settings`)**
   - Khusus Admin: isi **Nama Sekolah**, **Alamat Sekolah**, **Kota Titimangsa**, **Tahun Ajaran**, serta **Nama & NIP Kepala Sekolah**.
   - Atur **Logo Web** dan **Kop Surat Resmi A4** (otomatis disinkronkan ke seluruh dokumen cetak PDF & Word `.doc`).
   - Atur **Batas Auto-Prune Log Audit Sekolah** (default `50` log terbaru; log lama terhapus otomatis setiap aktivitas baru tercatat), kebijakan **Portal Murid**, opsi **Domain / URL Portal Publik** (kosongkan agar link `/murid` dan `/dudi/...` otomatis mengikuti domain web yang sedang dibuka, atau isi bila ingin mengunci ke satu domain sekolah tetap), serta fitur **Hapus Data / Reset Data Sekolah** (konfirmasi Password Admin + ketik `HAPUS DATA`) untuk memulai data baru sambil mempertahankan akun **Administrator** & pengaturan default sekolah.
3. **Konfigurasi Aturan Nilai & KKM (`/dashboard/settings`)**
   - Tetapkan **KKM Sekolah** (mis. `70`), batas **Tindak Lanjut**, mode predikat (`Kompeten / Belum Kompeten` atau `4 Level`), metode agregasi (`Rerata Sederhana` vs `Rerata Berbobot 70% DUDI : 30% Guru`), serta pembulatan.
   - Centang *"Terapkan aturan KKM ini ke semua Guru Pembimbing"* agar standar penilaian seragam satu sekolah.
4. **Isi Grup Menu Database Induk Sekolah (`/dashboard/admin/database/*`)**
   - **Database → Data Murid (`/dashboard/admin/database/students`)**: Simpan biodata induk murid (input manual, impor Excel `.xlsx`/`.csv`, atau tarik data aktif), filter kelas/konsentrasi/status, ekspor `.xlsx`, serta plotting murid ke Guru Pembimbing memakai **kotak ketik/pencarian guru cepat** (akun Admin otomatis dikecualikan).
   - **Database → Data Guru (`/dashboard/admin/database/teachers`)**: Simpan direktori guru (Nama, NIP, Email, HP, Jurusan/Mapel) lewat input/impor/tarik akun guru pembimbing aktif, lalu klik **Buat Akun Login** 1-klik langsung dari daftar guru.
   - **Database → Data Dudi (`/dashboard/admin/database/dudi`)**: Simpan direktori Mitra DUDI sekolah beserta plotting **multi-guru pembimbing** menggunakan komponen **cari & + Tambah guru menjadi chip** (tidak lagi dinding ceklist yang panjang), impor/ekspor Excel, dan sinkronkan ke Mitra DUDI guru terkait.
5. **Siapkan Akun Guru & Kunci API AI (`/dashboard/admin`, `/dashboard/admin/ai-settings`)**
   - Buat akun Guru Pembimbing pada menu **Akun Guru & Rekap** (tersedia pilihan *Ambil Cepat dari Database Guru* atau pantau tab **3. Log Audit Sekolah**).
   - Buka **Kunci API AI (Gemini)** -> masukkan password menu AI -> simpan Google Gemini API Key & jalankan **Test Koneksi AI** agar model kompatibel terpilih otomatis untuk seluruh fitur Modul Ajar PKL dan Generator Deskripsi AI.
6. **Cek & Cetak Semua Akun Portal Murid & Mitra DUDI (`/dashboard/admin/portals`)**
   - Buka menu **Akun Portal Murid & DUDI** untuk memantau seluruh akun NIS + PIN Portal Murid serta Magic Link + PIN Portal DUDI lintas guru.
   - Gunakan filter **Guru Pembimbing**, **Kelas**, **Konsentrasi Keahlian**, **Mitra DUDI**, **Status Aktivitas**, atau pencarian bebas, lalu klik **Cetak PDF (Semua)**, **Cetak Kartu Potong (PDF)**, atau **Unduh Word (`.doc`)**.

---

## B. Alur Kerja Guru Pembimbing PKL (Dari Awal Sampai Cetak Rapor)

1. **Lengkapi Profil & TTD Saya (`/dashboard/profile`)**
   - Pastikan nama lengkap + gelar, NIP, foto profil, dan **Tanda Tangan Digital Guru Pembimbing PKL** sudah tersimpan pada menu **Profil & TTD Saya**. TTD ini dapat diganti sewaktu-waktu dan otomatis muncul pada Cetak PDF serta Word (`.doc`).
2. **Daftarkan Mitra DUDI, TTD Instruktur & Magic Link (`/dashboard/dudi`)**
   - Klik **Ambil dari Database** untuk memilih DUDI yang telah diplot Admin untuk Anda (atau klik **Tambah Mitra DUDI** / **Impor Excel**), lengkapi **TTD Digital Instruktur DUDI**, lalu klik **WhatsApp** / **Salin Link + PIN** untuk mengirimkan Magic Link + PIN 6-digit kepada Instruktur DUDI.
3. **Susun Tujuan & Rubrik PKL · 4 TP 12/8 Indikator (`/dashboard/rubrics`)**
   - Buka menu **Tujuan & Rubrik PKL**. Gunakan mode tampilan **Per Mitra DUDI** (accordion dropdown agar ringkas).
   - Klik **Muat Template Resmi 2026** -> pilih konsentrasi & sektor DUDI yang sesuai (`DKV`, `TKJ`, `Farmasi`, `Layanan Perbankan`, `Akuntansi`, `Bisnis Digital`, `Manajemen Perkantoran`, atau `TSM`).
   - Setiap paket menyediakan **2 TP Instruktur DUDI** (`12 indikator` per TP, bobot `3.5 + 3.5 = 70%`) + **2 TP Guru Pembimbing** (`8 indikator` per TP, bobot `1.5 + 1.5 = 30%`).
   - Jika memiliki rubrik preset lama yang belum memiliki nilai siswa, klik **Upgrade 12/8** untuk memperbarui indikatornya dengan aman.
   - Klik **Cetak TP** atau **.doc** pada DUDI untuk mengunduh lembar kontrak TP & instrumen observasi lengkap dalam PDF maupun Word (`Arial Narrow 12pt`).
4. **Buat Modul Ajar PKL 6 Bulan (`/dashboard/modules`)**
   - Buka **Modul Ajar PKL**, pilih Mitra DUDI sehingga seluruh **4 TP** (TP DUDI + TP Guru) termuat beserta indikatornya.
   - Klik **Susun draf (Lokal)** atau **Generate AI (Gemini)**. Pratinjau dokumen 6 bulan tampil di sebelah kanan, lengkap dengan Kop Surat & TTD Digital Guru + Instruktur DUDI.
   - Simpan ke database, lalu cetak **PDF A4** atau unduh **Word (.doc)**.
5. **Daftarkan Murid, Atur/Samakan PIN, Rotasi TRS & Cek Akun Portal (`/dashboard/students`, `/dashboard/portals`)**
   - Klik **Ambil dari Database** di menu **Data Murid & Nilai** untuk menarik murid yang sudah diplot Admin sekaligus (atau pakai **Tambah Murid** / **Impor Excel** `.xlsx/.xls`): saat menambah, mengedit, mengambil dari Database, atau mengimpor Excel, Guru/Admin dapat memasukkan **PIN Portal 6-digit kustom** (mis. `123456`) maupun memakai **Atur / Samakan PIN** massal. Murid tetap dapat mengubah ke PIN pribadi kapan saja melalui Portal Murid.
   - Tambahkan **Penempatan / Rotasi DUDI** (mendukung multi-DUDI TRS R1/R2), lalu buka **Akun Portal Murid & DUDI** untuk menyalin atau mencetak kartu PDF / Word `.doc` berisi NIS + PIN Murid dan Magic Link + PIN DUDI khusus peserta didik bimbingan Anda.
6. **Penilaian TP Guru, Jurnal Murid, Konsolidasi & Cetak Rapor (`/dashboard/students/[id]`)**
   - Setelah Instruktur DUDI mengisi skor TP 1 & TP 2, buka halaman **Nilai Guru & Konsolidasi** murid:
     - **Tab 2 (`Input Nilai TP Guru`)**: Pilih `Ya (1)` atau `Tidak (0)` pada semua indikator TP 3 & TP 4, lalu simpan penugasan.
     - **Tab 1 (`Konsolidasi TRS & Deskripsi`)**: Gunakan **Generate Semua (Lokal)** atau **Generate Semua (AI)** (atau per-TP) untuk menyusun deskripsi capaian yang objektif, sunting bila perlu, lalu klik **Simpan Perubahan Deskripsi**.
     - **Tab 3 (`Absensi, Catatan, Finalisasi & Audit`)**: Periksa **Tugas, Job Sheet & Portofolio Murid** (tulis umpan balik Guru & cetak PDF/Word `.doc` portofolio tugas), periksa **Jurnal Kegiatan Harian Murid**, isi rekap absensi `Sakit / Izin / Tanpa Keterangan`, buat **Catatan Akhir Guru** via Lokal/AI, lalu klik **Finalisasi & Kunci Rapor**.
   - Terakhir, cetak **Daftar Nilai Akhir PKL (PDF A4)** atau unduh **Word (.doc Arial Narrow 12pt)**.

---

## C. Alur Kerja Instruktur Dunia Kerja (`/dudi/[accessToken]`)

1. Buka **Magic Link** yang dikirim oleh Guru Pembimbing melalui WhatsApp.
2. Masukkan **PIN 6-Digit** untuk membuka daftar murid binaan khusus DUDI Anda.
3. Klik kartu murid -> pilih **TP 1** atau **TP 2** (masing-masing **12 indikator**).
4. Berikan penilaian objektif **Ya (1)** (dilakukan sesuai SOP/K3LH) atau **Tidak (0)** (belum dikuasai/butuh bimbingan) untuk setiap indikator, lalu klik **Simpan**. Gunakan tombol **+ Tugas** bila murid mengulang tugas atau mengerjakan proyek baru.
5. Isi **Catatan Akhir Instruktur** sebelum menutup sesi.

---

## D. Alur Kerja Murid Peserta PKL (`/murid`)

1. Dapatkan **PIN 6-Digit Portal Murid** dari Guru Pembimbing PKL Anda, lalu buka halaman `/murid`.
2. Masukkan **NIS** dan **PIN 6-Digit** untuk masuk.
3. Periksa **Tab 1 (Ringkasan & DUDI)** dan **Tab 2 (Target TP & Nilai)** untuk mengetahui mitra DUDI, instruktur, jadwal, dan target kompetensi PKL.
4. Pelajari **Tab 3 (Modul & Job Sheet)** sebelum praktik (berisi ketentuan K3LH, tahapan Job Sheet, latihan Asesmen Mandiri, dan pertanyaan Refleksi).
5. Kerjakan **Tab 4 (Tugas & Lembar Kerja)** berurutan sesuai **Panduan Pembelajaran Mendalam PKL SMK 2026**. Pada setiap pengiriman bukti tugas, gunakan **Toggle Switch** untuk memilih **Upload File / Foto** *atau* **Tautan URL** sesuai **Penjelasan Bukti** yang tertera di bawah formulir:
   - **1. Asesmen Mandiri (B/S) — Tahap Memahami *(Kerjakan Pertama)*:** dikerjakan saat orientasi POS & K3LH sebelum praktik kerja nyata. *Bukti (opsional/disarankan)*: foto kegiatan orientasi/briefing K3LH & POS atau tautan catatan orientasi awal.
   - **2. Job Sheet / Lembar Kerja (TP DUDI) — Tahap Mengaplikasi:** dikerjakan berulang sesuai proyek nyata di DUDI (disertai **Tab 5. Jurnal Harian**). *Bukti*: foto proses/hasil karya produk, screenshot software, berkas laporan PDF/Word, atau tautan Google Drive/portofolio (tetap patuhi NDA DUDI).
   - **3. Jurnal Refleksi — Tahap Merefleksi:** evaluasi berkala atas kendala, capaian, & pengembangan diri. *Bukti (opsional)*: foto diskusi asistensi/revisi bersama Instruktur/Guru atau catatan revisi.
   - **4. Alur Bisnis & Wirausaha (TP 3 & TP 4) — Tahap Akhir:** pemetaan alur bisnis DUDI, budaya kerja SOP, portofolio karya terbaik, & ide wirausaha. *Bukti*: foto/diagram alur kerja DUDI, kolase karya terbaik, atau tautan/file salindia presentasi laporan PKL.
6. Isi **Tab 5 (Jurnal Harian PKL)** secara rutin sepulang PKL, dan lengkapi **Tab 6 (Profil & TTD)** (foto profil, kontak, **ganti PIN pribadi** jika sekolah memberi PIN awal seragam, serta **Tanda Tangan Elektronik Murid**).
7. Klik **Cetak PDF Tugas** atau **Unduh .doc** kapan saja: bagian tersusun runtut sesuai urutan Panduan 2026 (`Memahami → Mengaplikasi → Merefleksi → Bisnis`), bukti foto tampil rapi pada lembar **Lampiran** terpisah, bukti tautan/berkas tercantum di tugas terkait, dan Rekap Jurnal Harian otomatis tampil di Lampiran hanya bila sudah ada entri jurnal.

---

## Rumus & Standar Nilai

$$\text{Skor Tugas} = \frac{\sum \text{Indikator bernilai 1}}{\text{Total Indikator TP}} \times 100$$

- **Skor TP** = Rata-rata dari seluruh penugasan (`Tugas 1..n`) pada TP tersebut.
- **Nilai Akhir (Mode Berbobot)**:
  $$\text{Nilai Akhir} = \frac{\sum (\text{Skor TP}_i \times \text{Bobot}_i)}{\sum \text{Bobot}_i}$$
  *(Default: 2 TP Instruktur DUDI × 3.5 = 70% dan 2 TP Guru Pembimbing × 1.5 = 30%).*
- **Format Dokumen Word (`.doc`)**: Seluruh ekspor Word menggunakan font resmi **Arial Narrow ukuran 12pt**, Kop Surat tersemat offline, tabel terstruktur, serta **Tanda Tangan Digital Guru Pembimbing & Instruktur DUDI**.
