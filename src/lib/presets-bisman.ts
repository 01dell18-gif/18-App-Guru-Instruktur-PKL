import type { PresetLearningObjective, RubricPreset } from "./presets";

// ============================================================================
// 1. LAYANAN PERBANKAN (BANK) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: BANK - Panduan PKL Konsentrasi Keahlian Layanan Perbankan (27 hal.)
// ============================================================================

export const BANK_PROGRAM = "Akuntansi dan Keuangan Lembaga";
export const BANK_CONCENTRATION = "Layanan Perbankan";

function buildBankTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab, integritas, dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan logbook/jurnal harian, monitoring berkala, laporan, dan komunikasi dengan instruktur bank (Verbatim Panduan BANK 2026 Hal. 26 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 25–27",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat Belum Kompeten akan diberikan penguatan karakter, kedisiplinan, serta pembimbingan intensif dalam penyusunan dokumentasi dan pelaporan selama masa PKL berlangsung.",
      indicators: [
        {
          category: "Jurnal & Dokumentasi",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL secara rutin, jujur, lengkap, dan tetap menjaga kerahasiaan data pribadi nasabah bank.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan pelaksanaan PKL dan berkonsultasi kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Kemandirian & Inisiatif",
          description:
            "Menunjukkan inisiatif mempelajari POS bank dan mencari solusi atas kendala administrasi/teknis sebelum meminta bantuan instruktur.",
        },
        {
          category: "Disiplin & Etika Bankir",
          description:
            "Mematuhi seluruh peraturan tempat PKL (jam kerja bank, standar grooming/berpakaian, kode etik bankir, kerahasiaan bank) serta menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Tenggat",
          description:
            "Menyelesaikan seluruh penugasan administrasi perbankan serta pelaporan berkala kepada sekolah dan DUDI tepat waktu sesuai jadwal.",
        },
        {
          category: "Respon Evaluasi",
          description:
            "Menerima arahan koreksi prosedur layanan nasabah maupun pencatatan transaksi dari instruktur secara profesional dan segera memperbaikinya.",
        },
        {
          category: "Validasi Logbook",
          description:
            "Memastikan jurnal kegiatan harian tervalidasi berkala oleh pembimbing/instruktur lembaga keuangan tanpa pelanggaran kerahasiaan data.",
        },
        {
          category: "Laporan PKL",
          description:
            "Menyelesaikan laporan PKL dengan menggunakan data alur prosedur, pengalaman kerja, dan hasil pengamatan operasional selama di bank sebagai bahan laporan atau presentasi.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis operasional bank dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi alur bisnis perbankan, peluang wirausaha keuangan, dan refleksi akhir (Diperluas 8 indikator dari Panduan BANK 2026 Hal. 25–27).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 26–27",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan laporan/paparan observasi alur bisnis operasional bank serta analisis peluang usaha layanan keuangan dan mengulang presentasi bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Bisnis Bank",
          description:
            "Menjelaskan alur bisnis operasional perbankan (penghimpunan dana, penyaluran kredit, dan layanan jasa) serta proses kerja pada unit kerjanya mulai dari pelayanan nasabah di front office hingga penyelesaian/pengarsipan di back office.",
        },
        {
          category: "Struktur & Tata Kelola",
          description:
            "Menguraikan pembagian peran antara front office (CS/Teller), bagian kredit (AO), dan back office serta kepatuhan KYC/APU-PPT.",
        },
        {
          category: "SOP & Mitigasi Risiko",
          description:
            "Menjelaskan SOP verifikasi dokumen, manajemen antrean/layanan prima, dan mitigasi risiko kesalahan transaksi di lembaga keuangan.",
        },
        {
          category: "Digitalisasi Layanan",
          description:
            "Mengidentifikasi pemanfaatan sistem inti perbankan (core banking), layanan digital, dan kanal QRIS/mobile banking di tempat PKL.",
        },
        {
          category: "Kewirausahaan Keuangan",
          description:
            "Mengidentifikasi peluang usaha di bidang layanan keuangan dan perbankan (misal: keagenan Laku Pandai/BRILink/Agen46, mitra akuisisi QRIS UMKM, jasa pembukuan usaha mikro, atau edukator literasi finansial) dengan alasan logis serta mempresentasikan ide wirausaha dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun laporan observasi dan bahan presentasi secara runtut, akurat secara istilah perbankan, bebas data rahasia nasabah, dan rapi.",
        },
        {
          category: "Komunikasi Presentasi",
          description:
            "Menyampaikan presentasi dengan artikulasi jelas, percaya diri, serta mampu menjawab pertanyaan teknis/studi kasus guru pembimbing secara tepat.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran, budaya kerja industri perbankan, dan pengalaman selama PKL sebagai bentuk refleksi pengembangan diri.",
        },
      ],
    },
  ];
}

// ============================================================================
// 2. AKUNTANSI (AK) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: AK - Panduan Perencanaan Pembelajaran PKL (26 hal.)
// ============================================================================

export const AK_PROGRAM = "Akuntansi dan Keuangan Lembaga";
export const AK_CONCENTRATION = "Akuntansi";

function buildAkTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan pemeriksaan logbook/jurnal harian, monitoring berkala, laporan observasi, dan komunikasi industri (Verbatim Panduan AK 2026 Hal. 24 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–25",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat Belum Kompeten akan diberikan penguatan karakter kedisiplinan, pembimbingan penyusunan ulang laporan observasi, serta pendampingan intensif oleh guru pembimbing selama masa PKL.",
      indicators: [
        {
          category: "Jurnal & Dokumentasi",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL secara rutin, jujur, terstruktur, dan lengkap dengan bukti aktivitas yang diizinkan perusahaan.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan pelaksanaan tugas dan kendala selama PKL kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Kemandirian & Inisiatif",
          description:
            "Menunjukkan inisiatif mencari solusi atas kendala teknis akuntansi/software (membaca panduan SAK, regulasi pajak, atau dokumentasi sistem) sebelum meminta bantuan.",
        },
        {
          category: "Disiplin & Etika Profesi",
          description:
            "Mematuhi seluruh tata tertib tempat PKL (jam kerja, standar kerapihan berpakaian kantor, etika profesi, dan kerahasiaan data) serta menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Waktu & Audit",
          description:
            "Menyelesaikan rekap dokumen akuntansi, kertas kerja, serta laporan tugas pembimbingan tepat waktu dan rapi untuk ditelusuri.",
        },
        {
          category: "Tindak Lanjut Koreksi",
          description:
            "Menerima umpan balik koreksi penjurnalan atau rekonsiliasi dari instruktur dan guru pembimbing dengan terbuka lalu menuntaskan perbaikannya.",
        },
        {
          category: "Validasi Logbook",
          description:
            "Memastikan entri logbook harian memperoleh konfirmasi berkala tanpa membocorkan data finansial rahasia milik klien/perusahaan.",
        },
        {
          category: "Laporan PKL",
          description:
            "Menyelesaikan laporan PKL tepat waktu dengan menggunakan alur sistem, pengalaman kerja, dan hasil pengamatan selama PKL (tanpa melanggar NDA klien) sebagai bahan laporan dan presentasi.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis Kantor Jasa Akuntan (KJA)/perusahaan dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat sidang/presentasi observasi alur bisnis akuntansi, peluang jasa profesional, dan refleksi akhir (Diperluas 8 indikator dari Panduan AK 2026 Hal. 24–25).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–25",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib merevisi paparan observasi siklus akuntansi dan peluang usaha jasa pembukuan/pajak lalu mengulang presentasi bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Kerja Akuntansi",
          description:
            "Menjelaskan secara runtut alur pekerjaan pada divisi akuntansi/KJA/KAP mulai dari penerimaan dokumen sumber, penjurnalan di sistem ERP, rekonsiliasi, hingga pelaporan keuangan dan pajak kepada supervisor.",
        },
        {
          category: "Struktur Pengendalian Internal",
          description:
            "Menjelaskan pemisahan tugas (segregation of duties), prosedur verifikasi bukti transaksi, dan struktur organisasi unit keuangan di tempat PKL.",
        },
        {
          category: "Kepatuhan Standar & Pajak",
          description:
            "Menguraikan penerapan prinsip akuntansi (SAK/SAP) dan kewajiban kepatuhan perpajakan yang diamati pada objek kerja di DUDI.",
        },
        {
          category: "Perangkat Lunak Akuntansi",
          description:
            "Menjelaskan alur penggunaan aplikasi pembukuan, spreadsheet, atau portal perpajakan elektronik yang diterapkan di tempat PKL.",
        },
        {
          category: "Kewirausahaan Jasa Akuntansi",
          description:
            "Mengidentifikasi peluang usaha/jasa profesional di bidang akuntansi (seperti jasa pembukuan UMKM digital, asistensi administrasi pajak, atau implementasi aplikasi POS/akuntansi) dengan alasan logis dan mempresentasikan ide wirausaha dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun laporan PKL dan bahan paparan presentasi secara sistematis, lugas, dan menjaga kerahasiaan angka bisnis asli klien.",
        },
        {
          category: "Komunikasi Sidang PKL",
          description:
            "Memaparkan hasil observasi dengan komunikasi yang jelas serta mampu menjawab pertanyaan guru pembimbing mengenai alur siklus akuntansi.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran, peningkatan hard skills maupun soft skills, serta evaluasi diri selama PKL sebagai bentuk refleksi pembelajaran yang mendalam.",
        },
      ],
    },
  ];
}

// ============================================================================
// 3. BISNIS DIGITAL (BD) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: BD - Panduan PKL Konsentrasi (26 hal.)
// ============================================================================

export const BD_PROGRAM = "Pemasaran";
export const BD_CONCENTRATION = "Bisnis Digital";

function buildBdTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan logbook harian, portofolio konten, monitoring berkala, dan komunikasi instruktur industri (Verbatim Panduan BD 2026 Hal. 24 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–25",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat belum kompeten akan diberikan penguatan karakter, etika komunikasi bisnis, dan pembimbingan intensif oleh guru pembimbing selama masa PKL berlangsung.",
      indicators: [
        {
          category: "Jurnal & Dokumentasi",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL secara rutin, jujur, dan lengkap.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan pelaksanaan tugas dan proyek kampanye kepada guru pembimbing secara berkala (sesuai jadwal).",
        },
        {
          category: "Kemandirian & Inisiatif",
          description:
            "Menunjukkan inisiatif mencari solusi atas kendala teknis/kreatif pemasaran digital sebelum meminta bantuan.",
        },
        {
          category: "Disiplin & Etika Digital",
          description:
            "Mematuhi aturan tempat PKL (jam kerja, kerapian berpakaian, etika komunikasi digital, NDA) dan menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Jadwal Publikasi",
          description:
            "Menyelesaikan aset kampanye, kalender konten, serta tugas pelaporan sekolah dan DUDI tepat waktu sesuai jadwal tayang.",
        },
        {
          category: "Responsif Terhadap Revisi",
          description:
            "Menerima arahan revisi copywriting, desain katalog, atau strategi promosi secara kooperatif lalu menindaklanjutinya dengan cepat.",
        },
        {
          category: "Validasi Logbook & Bukti",
          description:
            "Melampirkan bukti aktivitas kerja digital (tanpa membocorkan data akun/akses internal) dan mengonfirmasikan jurnal kepada instruktur.",
        },
        {
          category: "Laporan & Portofolio",
          description:
            "Menyelesaikan laporan PKL dan menggunakan data analitik, portofolio konten, pengalaman, serta hasil pengamatan selama PKL sebagai bahan laporan atau presentasi.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis perusahaan/agensi digital dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi alur pemasaran digital/e-commerce, peluang wirausaha digital, dan refleksi akhir (Diperluas 8 indikator dari Panduan BD 2026 Hal. 24–26).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–26",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan laporan/presentasi alur bisnis digital serta analisis peluang wirausaha daring dan mengulang pemaparan bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Bisnis Digital",
          description:
            "Menjelaskan alur pekerjaan pada divisi pemasaran digital / e-commerce mulai dari penerimaan client/product brief, riset pasar, produksi konten, publikasi, hingga pelaporan metrik performa kepada supervisor.",
        },
        {
          category: "Struktur Tim & Peran",
          description:
            "Menguraikan struktur tim bisnis digital (content creator, advertiser, CS marketplace, admin operasional) serta alur komunikasinya.",
        },
        {
          category: "Analisis Funnel & Metrik",
          description:
            "Menjelaskan indikator performa digital (reach, CTR, konversi, ROAS, atau SLA pemrosesan order) yang diterapkan di tempat PKL.",
        },
        {
          category: "Ekosistem Tools Digital",
          description:
            "Menjelaskan platform e-commerce, analitik web/sosial media, dan alat otomasi operasional yang dimanfaatkan selama PKL.",
        },
        {
          category: "Kewirausahaan Digital",
          description:
            "Mengidentifikasi peluang usaha di bidang bisnis digital (seperti agensi manajemen media sosial, affiliate marketing, jasa foto/video katalog, atau toko daring mandiri) dengan alasan logis dan mempresentasikan ide wirausaha dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun laporan observasi PKL dan dek presentasi terstruktur berbasis data metrik umum tanpa melanggar NDA mitra DUDI.",
        },
        {
          category: "Komunikasi Presentasi",
          description:
            "Menyampaikan presentasi hasil observasi dengan komunikasi persuasif, jelas, dan mampu menjawab pertanyaan evaluasi dengan tepat.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran dan pengalaman kerja selama PKL sebagai bentuk refleksi pembelajaran.",
        },
      ],
    },
  ];
}

// ============================================================================
// 4. MANAJEMEN PERKANTORAN (MP) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: MP - Panduan PKL Konsentrasi (24 hal.)
// ============================================================================

export const MP_PROGRAM = "Manajemen Perkantoran dan Layanan Bisnis";
export const MP_CONCENTRATION = "Manajemen Perkantoran";

function buildMpTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan logbook, jurnal refleksi, laporan, dan komunikasi dengan instruktur industri (Verbatim Panduan MP 2026 Hal. 23 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 23–24",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat belum kompeten akan diberikan penguatan karakter dan pembimbingan intensif selama PKL.",
      indicators: [
        {
          category: "Jurnal & Dokumentasi",
          description:
            "Mengisi jurnal/logbook kegiatan secara rutin, jujur, dan lengkap.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan kepada guru pembimbing secara berkala (sesuai jadwal).",
        },
        {
          category: "Kemandirian & Inisiatif",
          description:
            "Menunjukkan inisiatif mencari solusi atas kendala teknis/administratif sebelum meminta bantuan.",
        },
        {
          category: "Disiplin & Etika Kantor",
          description:
            "Mematuhi aturan tempat PKL (jam kerja, berpakaian/grooming, etika kantor) dan menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Layanan & Tugas",
          description:
            "Menyelesaikan pekerjaan kesekretariatan/kearsipan dan pelaporan berkala kepada sekolah maupun DUDI tepat pada waktunya.",
        },
        {
          category: "Sikap Terhadap Evaluasi",
          description:
            "Menerima arahan perbaikan tata naskah dinas, etiket layanan tamu, atau sistem arsip secara sopan lalu segera memperbaikinya.",
        },
        {
          category: "Validasi Logbook Kantor",
          description:
            "Menjaga kerahasiaan dokumen instansi sambil memastikan jurnal kegiatan PKL mendapat verifikasi rutin instruktur/supervisor.",
        },
        {
          category: "Laporan PKL",
          description:
            "Menyelesaikan laporan PKL dan menggunakan data, pengalaman, dan hasil pengamatan selama PKL sebagai bahan laporan atau presentasi.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis perusahaan/instansi dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi tata kelola dokumen, peluang usaha layanan perkantoran, dan refleksi akhir (Diperluas 8 indikator dari Panduan MP 2026 Hal. 23–24).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 23–24",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib menyempurnakan laporan observasi alur pengelolaan dokumen/layanan instansi dan mengulang presentasi bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Kerja Administrasi",
          description:
            "Menjelaskan alur pekerjaan pada divisi administrasi/pengelolaan dokumen di perusahaan mulai dari penerimaan surat/disposisi hingga distribusi dan pengarsipan digital/fisik kepada pimpinan unit.",
        },
        {
          category: "Struktur Organisasi Unit",
          description:
            "Memetakan struktur organisasi, fungsi kesekretariatan/front-office, dan alur koordinasi antarunit kerja di tempat PKL.",
        },
        {
          category: "SOP Tata Naskah & Arsip",
          description:
            "Menjelaskan SOP pencatatan surat, klasifikasi arsip aktif/inaktif, serta standar layanan prima dan K3LH perkantoran.",
        },
        {
          category: "Otomasi Perkantoran",
          description:
            "Menguraikan aplikasi persuratan elektronik (e-office), manajemen dokumen cloud, dan peralatan kantor yang digunakan di DUDI.",
        },
        {
          category: "Kewirausahaan Perkantoran",
          description:
            "Mengidentifikasi peluang usaha di bidang manajemen perkantoran khususnya layanan administrasi dan manajemen dokumen dengan alasan logis dan mempresentasikan ide wirausaha dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun laporan PKL dan salindia presentasi dengan tata bahasa Indonesia baku, sistematis, dan tanpa melanggar kerahasiaan instansi.",
        },
        {
          category: "Komunikasi & Tanya Jawab",
          description:
            "Mempresentasikan hasil observasi dengan sikap profesional, jelas, serta mampu menjawab pertanyaan evaluasi dengan argumentasi runtut.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran dan pengalaman kerja selama PKL sebagai bentuk refleksi pembelajaran.",
        },
      ],
    },
  ];
}

export type BismanPresetId =
  | "BANK_UMUM_2026"
  | "BANK_BPR_2026"
  | "BANK_LKM_KSP_2026"
  | "AK_KAP_KJA_2026"
  | "AK_PERUSAHAAN_2026"
  | "AK_KEUANGAN_PEMDA_2026"
  | "BD_AGENSI_2026"
  | "BD_ECOMMERCE_2026"
  | "BD_OMNICHANNEL_2026"
  | "MP_KORPORASI_2026"
  | "MP_PEMERINTAH_2026"
  | "MP_BACKOFFICE_2026";

export const BISMAN_PRESETS: Record<BismanPresetId, RubricPreset> = {
  // --------------------------------------------------------------------------
  // BANK (3 Bidang DUDI)
  // --------------------------------------------------------------------------
  BANK_UMUM_2026: {
    id: "BANK_UMUM_2026",
    category: "BANK",
    shortTitle: "Perbankan — Bank Umum (KC/KCP)",
    dudiSector: "Bank Umum Konvensional / Syariah (KC, KCP & Kantor Kas)",
    pageRef: "Hal. 1–5, 9, 25–27",
    label:
      "Layanan Perbankan: Bank Umum — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BANK_PROGRAM,
    concentration: BANK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 CS (Hal. 3), Bidang 2 Teller (Hal. 4), Bidang 3 Back Office (Hal. 5), dan Bidang 7 Digital Banking (Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27) yang otomatis ter-deduplikasi lintas DUDI Layanan Perbankan.",
    objectives: [
      {
        code: "BANK_UMUM_TP1",
        title:
          "Melaksanakan layanan frontliner (Customer Service & asistensi Teller): informasi produk, verifikasi KYC/CDD, administrasi rekening, serta pemrosesan slip transaksi sesuai standar Service Excellence.",
        description:
          "Adaptasi resmi Bidang 1 (CS, Hal. 3) & Bidang 2 (Teller, Hal. 4) Panduan PKL Layanan Perbankan 2026. Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan satu lawan satu (one-on-one mentoring) pada simulasi greeting Service Excellence, verifikasi dokumen KYC/CDD, pemeriksaan keaslian uang (3D), dan ketelitian pencocokan slip transaksi.",
        indicators: [
          {
            category: "Service Excellence",
            description:
              "Menerapkan standar grooming perbankan, salam, senyum, sapa, serta bahasa tubuh ramah dan profesional saat menyambut nasabah.",
          },
          {
            category: "Informasi Produk",
            description:
              "Menyampaikan informasi produk penghimpunan dana (tabungan, giro, deposito) dan jasa bank secara jelas sesuai brosur/POS bank.",
          },
          {
            category: "Verifikasi KYC/CDD",
            description:
              "Memeriksa kelengkapan dan keabsahan dokumen identitas nasabah (KTP/NPWP/formulir) sesuai prinsip KYC/CDD dan APU-PPT.",
          },
          {
            category: "Administrasi Rekening",
            description:
              "Membantu pengisian/input formulir pembukaan, pembaruan data CIF, dan pemeliharaan rekening nasabah di bawah supervisi.",
          },
          {
            category: "Verifikasi Slip",
            description:
              "Memeriksa kesesuaian tanggal, nomor rekening, nama, nominal angka/terbilang, dan tanda tangan pada slip setoran/penarikan/transfer.",
          },
          {
            category: "Deteksi Uang & Hitung",
            description:
              "Mengenali ciri keaslian uang rupiah (3D/UV) dan menyortir/menghitung uang tunai dengan rapi dan teliti sesuai supervisi teller.",
          },
          {
            category: "Simulasi CBS",
            description:
              "Mengoperasikan menu dasar sistem administrasi/Core Banking System (CBS) secara akurat sesuai hak akses yang diberikan.",
          },
          {
            category: "Penanganan Keluhan",
            description:
              "Mencatat pertanyaan atau keluhan awal nasabah dengan empatik dan meneruskannya kepada petugas berwenang secara tepat.",
          },
          {
            category: "Balancing Harian",
            description:
              "Membantu mencocokkan rekap bundel slip/warkat dengan daftar transaksi akhir hari (balancing/end-of-day).",
          },
          {
            category: "Kerahasiaan Bank",
            description:
              "Menjaga kerahasiaan data, saldo, PIN, dan informasi rekening nasabah serta kebersihan area meja layanan (clean desk policy).",
          },
          {
            category: "Ketepatan Verifikasi & Validasi",
            description:
              "Melaksanakan pengecekan ulang kelengkapan tanda tangan nasabah, validitas e-KTP, dan keakuratan nominal sebelum transaksi diproses.",
          },
          {
            category: "Etika Grooming & Sikap Prima",
            description:
              "Menerapkan standar penampilan kerja perbankan (grooming), sikap sigap, senyum-sapa-salam, dan manajemen antrean nasabah secara konsisten.",
          },
        ],
      },
      {
        code: "BANK_UMUM_TP2",
        title:
          "Melaksanakan dukungan operasional Back Office (warkat, kliring/remittance, arsip) serta edukasi layanan Digital Banking dan E-Channel (Mobile Banking, QRIS, ATM/CRM).",
        description:
          "Adaptasi resmi Bidang 3 (Back Office, Hal. 5), Bidang 7 (Digital Banking, Hal. 9), & Bidang 8 (Arsiparis, Hal. 10) Panduan PKL Layanan Perbankan 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5, 9–10",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang latihan pemeriksaan kelengkapan formal warkat, pengindeksan arsip transaksi, dan simulasi pendampingan aktivasi e-channel bersama supervisor.",
        indicators: [
          {
            category: "Pemeriksaan Warkat",
            description:
              "Memeriksa kelengkapan syarat formal warkat kliring/pemindahbukuan (cek, bilyet giro, formulir BI-FAST/SKNBI/RTGS) di bawah supervisi.",
          },
          {
            category: "Verifikasi Settlement",
            description:
              "Membantu pengecekan data pengiriman/penerimaan dana antarbank agar nomor rekening, kode bank, dan nominal bebas salah ketik.",
          },
          {
            category: "Digital Onboarding",
            description:
              "Mendampingi nasabah melakukan instalasi, registrasi, dan aktivasi aplikasi Mobile Banking atau pembukaan rekening digital tanpa meminta PIN/OTP.",
          },
          {
            category: "Layanan E-Channel",
            description:
              "Mengedukasi nasabah penggunaan fitur dasar ATM/CRM, Internet Banking, dan pembayaran QRIS secara aman.",
          },
          {
            category: "Edukasi Keamanan Siber",
            description:
              "Mengingatkan nasabah agar tidak membagikan OTP, password, atau CVV kepada pihak mana pun (anti social engineering).",
          },
          {
            category: "Registrasi Dokumen",
            description:
              "Mencatat surat masuk/keluar operasional serta buku register warkat dan kartu ATM/buku tabungan secara tertib.",
          },
          {
            category: "Pengarsipan Harian",
            description:
              "Mengelompokkan dan menata bundel voucher/warkat transaksi harian sesuai tanggal, jenis transaksi, dan kode unit.",
          },
          {
            category: "Alih Media Digital",
            description:
              "Memindai (scanning) dokumen operasional/berkas nasabah dengan penamaan file baku agar mudah ditelusuri kembali.",
          },
          {
            category: "Ketepatan Waktu SLA",
            description:
              "Menyelesaikan penugasan administrasi back office sebelum batas waktu cut-off transaksi harian yang ditetapkan bank.",
          },
          {
            category: "Kolaborasi & Kepatuhan",
            description:
              "Bekerja sama dengan tim frontliner/supervisor dan menerapkan prosedur dual control serta K3LH ruang kerja kantor.",
          },
          {
            category: "Rekonsiliasi & Verifikasi Warkat",
            description:
              "Melakukan pencocokan jumlah fisik warkat transaksi harian dengan daftar mutasi sistem guna mencegah selisih pembukuan end-of-day.",
          },
          {
            category: "Pengarsipan Tertib & Aman",
            description:
              "Menyimpan berkas register warkat dan dokumen layanan e-channel ke dalam ordner terindeks di ruang arsip terkunci sesuai retensi dokumen.",
          },
        ],
      },
      ...buildBankTeacherObjectives("BANK_UMUM"),
    ],
  },

  BANK_BPR_2026: {
    id: "BANK_BPR_2026",
    category: "BANK",
    shortTitle: "Perbankan — BPR / BPRS",
    dudiSector: "Bank Perekonomian Rakyat (Konvensional & Syariah)",
    pageRef: "Hal. 1–4, 6–8, 10, 25–27",
    label:
      "Layanan Perbankan: BPR / BPRS — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BANK_PROGRAM,
    concentration: BANK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1–2 (Layanan & Kas, Hal. 3–4), Bidang 4 (Admin Kredit/Pembiayaan, Hal. 6), Bidang 6 (KYC/APU-PPT, Hal. 8), dan Bidang 8 (Arsip Jaminan, Hal. 10), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27).",
    objectives: [
      {
        code: "BANK_BPR_TP1",
        title:
          "Melaksanakan pelayanan nasabah simpanan/tabungan/deposito, verifikasi KYC/APU-PPT, serta asistensi transaksi kas operasional BPR/BPRS secara akurat dan ramah.",
        description:
          "Adaptasi resmi Bidang 1 (CS, Hal. 3), Bidang 2 (Teller, Hal. 4), & Bidang 6 (Kepatuhan KYC, Hal. 8) Panduan PKL Layanan Perbankan 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4, 8",
        isVerbatim: false,
        defaultFollowUp:
          "Pembimbingan intensif pengenalan akad/produk BPR/BPRS, pengecekan formulir KYC/CDD, serta latihan ketelitian pencatatan slip setoran dan angsuran nasabah.",
        indicators: [
          {
            category: "Penampilan & Etika",
            description:
              "Berpenampilan rapi sesuai standar BPR/BPRS serta menerapkan 3S (senyum, salam, sapa) saat melayani nasabah.",
          },
          {
            category: "Informasi Produk BPR",
            description:
              "Menjelaskan secara akurat syarat dan fitur dasar produk tabungan, deposito berjangka, atau akad syariah (wadi'ah/mudharabah).",
          },
          {
            category: "Verifikasi Identitas",
            description:
              "Memeriksa kelengkapan dokumen identitas dan kesesuaian profil nasabah (KYC/CDD) pada pembukaan rekening baru.",
          },
          {
            category: "Pengkinian Data (APU-PPT)",
            description:
              "Membantu pemutakhiran data profil nasabah pada sistem sesuai ketentuan kepatuhan APU-PPT dan PPPSPM.",
          },
          {
            category: "Administrasi Slip Kas",
            description:
              "Memeriksa kelengkapan slip setoran tabungan, penarikan, pencairan bilyet deposito, serta bukti setor angsuran kredit.",
          },
          {
            category: "Penghitungan Uang",
            description:
              "Menghitung dan menyortir uang tunai secara teliti serta mengidentifikasi uang layak edar/tidak layak edar dan keaslian (3D).",
          },
          {
            category: "Pencatatan Buku Tabungan",
            description:
              "Membantu pencetakan mutasi buku tabungan dan pengecekan saldo secara tepat di bawah pengawasan petugas.",
          },
          {
            category: "Rekap Transaksi Kolektor",
            description:
              "Membantu mencocokkan daftar setoran jemput bola (kolektor lapangan) dengan bukti kuitansi dan slip masuk.",
          },
          {
            category: "Balancing Akhir Hari",
            description:
              "Membantu penataan voucher kas masuk/keluar serta pencocokan total mutasi kas harian.",
          },
          {
            category: "Kerahasiaan & Integritas",
            description:
              "Menjaga kerahasiaan data nasabah, bekerja jujur tanpa merekayasa catatan, dan mematuhi instruksi supervisor.",
          },
          {
            category: "Ketelitian Penghitungan Kas",
            description:
              "Memastikan keakuratan penghitungan fisik uang tunai/bilyet simpanan dan keaslian uang sesuai prinsip kehati-hatian BPR/BPRS.",
          },
          {
            category: "Standar Layanan & Clean Desk",
            description:
              "Menerapkan standar grooming, komunikasi ramah kepada nasabah mikro/UMKM, dan menjaga meja layanan tetap rapi serta aman.",
          },
        ],
      },
      {
        code: "BANK_BPR_TP2",
        title:
          "Melaksanakan administrasi berkas kredit/pembiayaan, asistensi Account Officer (AO), pengarsipan dokumen agunan, dan kepatuhan standar operasional BPR/BPRS.",
        description:
          "Adaptasi resmi Bidang 4 (Administrasi Kredit, Hal. 6), Bidang 5 (AO, Hal. 7), & Bidang 8 (Arsiparis Jaminan, Hal. 10) Panduan PKL Layanan Perbankan 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6–7, 10",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang pemeriksaan checklist kelengkapan berkas permohonan kredit/pembiayaan dan sistem pengindeksan arsip agunan bersama staf Admin Kredit.",
        indicators: [
          {
            category: "Checklist Berkas Kredit",
            description:
              "Memeriksa kelengkapan dokumen permohonan kredit/pembiayaan (KTP, KK, legalitas usaha, bukti penghasilan, dan salinan agunan).",
          },
          {
            category: "Pencatatan Register",
            description:
              "Mencatat berkas permohonan masuk, tanggal terima, dan status kelengkapan pada buku/spreadsheet register kredit.",
          },
          {
            category: "Input Data Awal",
            description:
              "Membantu input data pemohon dan persiapan permintaan informasi debitur (SLIK OJK) di bawah supervisi pejabat berwenang.",
          },
          {
            category: "Simulasi Angsuran",
            description:
              "Menghitung tabel simulasi angsuran (bunga flat/anuitas atau margin murabahah) menggunakan spreadsheet secara tepat.",
          },
          {
            category: "Dukungan AO",
            description:
              "Menyiapkan berkas kunjungan survei/canvassing atau membantu pengumpulan data prospek nasabah UMKM bersama AO.",
          },
          {
            category: "Draf Akad & Perjanjian",
            description:
              "Membantu menyiapkan kelengkapan lampiran draf perjanjian kredit/akad pembiayaan dan materai sesuai checklist.",
          },
          {
            category: "Verifikasi Dokumen Agunan",
            description:
              "Mencocokkan nomor identitas fotokopi jaminan (BPKB/SHM) dengan lembar tanda terima dokumen secara teliti.",
          },
          {
            category: "Pengarsipan Berkas",
            description:
              "Menata map file debitur (loan file) berdasarkan kode register, nomor rekening pinjaman, dan urutan kronologis.",
          },
          {
            category: "Pemantauan Jatuh Tempo",
            description:
              "Membantu menyusun daftar pengingat tanggal jatuh tempo angsuran, asuransi, atau perpanjangan deposito.",
          },
          {
            category: "Keamanan & Kerapian Arsip",
            description:
              "Mematuhi aturan akses ruang arsip/vault (dual control), menjaga kerahasiaan berkas debitur, dan menerapkan 5R.",
          },
          {
            category: "Kelengkapan Berkas Agunan",
            description:
              "Memeriksa kelengkapan daftar periksa (checklist) berkas permohonan kredit, identitas debitur/pasangan, dan salinan bukti kepemilikan agunan.",
          },
          {
            category: "Pelaporan Progres AO",
            description:
              "Membantu menyusun rekapitulasi tindak lanjut survei/kolektibilitas angsuran secara objektif untuk dilaporkan kepada kepala bagian kredit.",
          },
        ],
      },
      ...buildBankTeacherObjectives("BANK_BPR"),
    ],
  },

  BANK_LKM_KSP_2026: {
    id: "BANK_LKM_KSP_2026",
    category: "BANK",
    shortTitle: "Perbankan — LKM / KSP / BMT",
    dudiSector: "Koperasi Simpan Pinjam (KSP/KSPPS), LPD, LKM & BMT",
    pageRef: "Hal. 1–4, 6–7, 9–10, 25–27",
    label:
      "Layanan Perbankan: LKM / KSP / BMT — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BANK_PROGRAM,
    concentration: BANK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) disesuaikan untuk operasional KSP/KSPPS/LPD/LKM/BMT dari Bidang 1–2, 4–5, 7, & 8 (Hal. 3–10), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27).",
    objectives: [
      {
        code: "BANK_LKM_TP1",
        title:
          "Melaksanakan pelayanan keanggotaan, penerimaan simpanan (pokok, wajib, sukarela), serta pencatatan transaksi kas harian LKM/KSP/BMT secara ramah dan akurat.",
        description:
          "Adaptasi resmi Bidang 1 (Layanan Nasabah, Hal. 3), Bidang 2 (Kasir, Hal. 4), & Bidang 7 (Layanan Digital/QRIS, Hal. 9) Panduan PKL Layanan Perbankan 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan praktik pencatatan buku anggota, verifikasi bukti kas masuk/keluar, dan prosedur balancing kas mikro harian bersama bendahara/kasir.",
        indicators: [
          {
            category: "Pelayanan Anggota",
            description:
              "Menyambut anggota/calon anggota dengan sikap ramah, sopan, dan komunikatif sesuai budaya lembaga keuangan mikro.",
          },
          {
            category: "Pendaftaran Anggota",
            description:
              "Membantu pemeriksaan identitas dan pengisian formulir pendaftaran/perubahan data buku daftar anggota.",
          },
          {
            category: "Edukasi Simpanan",
            description:
              "Menjelaskan perbedaan simpanan pokok, wajib, sukarela, atau simpanan berjangka/tabungan syariah dengan benar.",
          },
          {
            category: "Bukti Transaksi Kas",
            description:
              "Membuat dan memeriksa bukti kas masuk/keluar (kuitansi/slip) mencakup tanggal, nomor anggota, nominal, dan paraf.",
          },
          {
            category: "Pencatatan Buku Simpanan",
            description:
              "Mencatat mutasi setoran, penarikan, dan saldo pada buku/kartu simpanan anggota tanpa coretan atau salah hitung.",
          },
          {
            category: "Deteksi & Sortir Uang",
            description:
              "Memeriksa keaslian uang tunai (3D) dan menata uang berdasarkan pecahan secara rapi sebelum disetor ke brankas.",
          },
          {
            category: "Setoran Jemput Bola",
            description:
              "Membantu rekapitulasi hasil pungutan simpanan/tabungan harian dari petugas lapangan dengan bukti setor fisik.",
          },
          {
            category: "Layanan Pembayaran Digital",
            description:
              "Membantu pencatatan transaksi non-tunai/PPOB/QRIS atau keagenan Laku Pandai (jika tersedia) secara teliti.",
          },
          {
            category: "Rekap Kas Harian",
            description:
              "Menjumlahkan total penerimaan dan pengeluaran kas harian serta mencocokkannya dengan fisik kas (balancing).",
          },
          {
            category: "Kerahasiaan & Etika",
            description:
              "Menjaga kerahasiaan data simpanan/pinjaman anggota serta bersikap jujur, disiplin, dan bertanggung jawab.",
          },
          {
            category: "Akurasi Slip & Buku Anggota",
            description:
              "Memastikan kesesuaian nominal pada bukti setoran, buku simpanan anggota, dan catatan mutasi kas harian koperasi/LKM.",
          },
          {
            category: "Edukasi & Komunikasi Ramah",
            description:
              "Memberikan informasi syarat keanggotaan serta jadwal simpanan secara jelas, santun, dan sesuai SOP lembaga.",
          },
        ],
      },
      {
        code: "BANK_LKM_TP2",
        title:
          "Melaksanakan administrasi permohonan pinjaman/pembiayaan mikro, pemantauan angsuran, pembukuan dasar, dan pengarsipan dokumen LKM/KSP/BMT.",
        description:
          "Adaptasi resmi Bidang 4 (Admin Kredit, Hal. 6), Bidang 5 (AO/Pemasaran, Hal. 7), & Bidang 8 (Arsip, Hal. 10) Panduan PKL Layanan Perbankan 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6–7, 10",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang latihan penghitungan angsuran pokok & jasa/margin, rekap kartu pinjaman, serta penataan berkas jaminan anggota di bawah supervisi.",
        indicators: [
          {
            category: "Verifikasi Berkas Pinjaman",
            description:
              "Memeriksa kelengkapan berkas pengajuan pinjaman/pembiayaan anggota (identitas, formulir, data usaha, dan jaminan).",
          },
          {
            category: "Register Pengajuan",
            description:
              "Mencatat pengajuan pinjaman masuk dan riwayat persetujuan pada buku register atau spreadsheet.",
          },
          {
            category: "Perhitungan Angsuran",
            description:
              "Menghitung jadwal angsuran (pokok, bunga/jasa, atau margin syariah) dan denda keterlambatan secara akurat.",
          },
          {
            category: "Kartu Pinjaman",
            description:
              "Memperbarui pencatatan sisa pokok pinjaman pada kartu kontrol/aplikasi koperasi setiap kali ada pembayaran angsuran.",
          },
          {
            category: "Daftar Kolektibilitas",
            description:
              "Membantu mengelompokkan daftar angsuran lancar dan jatuh tempo sebagai bahan tindak lanjut petugas lapangan.",
          },
          {
            category: "Dukungan Pemasaran Mikro",
            description:
              "Membantu penyiapan materi informasi produk simpan pinjam atau pencatatan prospek pelaku UMKM sekitar.",
          },
          {
            category: "Pembukuan Harian",
            description:
              "Membantu memasukkan rekap transaksi harian ke jurnal/spreadsheet kas dan buku pembantu sesuai pos akun.",
          },
          {
            category: "Pengarsipan Voucher",
            description:
              "Mengurutkan dan membundel bukti transaksi masuk/keluar serta surat perjanjian pinjaman berdasarkan tanggal dan nomor bukti.",
          },
          {
            category: "Kontrol Dokumen Jaminan",
            description:
              "Mencatat masuk-keluar dokumen agunan anggota pada daftar inventaris jaminan sesuai arahan pengurus/manajer.",
          },
          {
            category: "Kerapian & K3LH Kantor",
            description:
              "Menjaga kerapian ruang layanan/arsip (5R), menyimpan dokumen sensitif di lemari terkunci, dan bekerja kolaboratif.",
          },
          {
            category: "Ketelitian Jadwal Angsuran",
            description:
              "Melakukan pemutakhiran daftar jatuh tempo angsuran anggota secara akurat untuk memudahkan pemantauan kolektibilitas oleh pengurus.",
          },
          {
            category: "Kepatuhan Pencatatan & K3",
            description:
              "Memastikan buku register pinjaman bebas koreksi tidak sah serta mematuhi keamanan perangkat komputer/kas selama bekerja.",
          },
        ],
      },
      ...buildBankTeacherObjectives("BANK_LKM"),
    ],
  },

  // --------------------------------------------------------------------------
  // AKUNTANSI (3 Bidang DUDI)
  // --------------------------------------------------------------------------
  AK_KAP_KJA_2026: {
    id: "AK_KAP_KJA_2026",
    category: "AK",
    shortTitle: "Akuntansi — KAP / KJA / Pajak",
    dudiSector: "Kantor Akuntan Publik (KAP), KJA & Konsultan Pajak (KKP)",
    pageRef: "Hal. 1–2, 7–10, 24–26",
    label:
      "Akuntansi: KAP / KJA / Konsultan Pajak — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: AK_PROGRAM,
    concentration: AK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 5 (Siklus & Buku Besar, Hal. 7), Bidang 6 (Komputer Akuntansi & Cloud ERP, Hal. 8), Bidang 7 (Perpajakan, Hal. 9), dan Bidang 8 (Asisten Audit, Hal. 10), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "AK_KAP_TP1",
        title:
          "Melaksanakan siklus akuntansi klien (verifikasi dokumen sumber, penjurnalan, buku besar, rekonsiliasi bank, dan penyesuaian) berbantuan software akuntansi/Cloud ERP secara akurat.",
        description:
          "Adaptasi resmi Bidang 5 (Siklus Akuntansi & GL, Hal. 7) & Bidang 6 (Komputer Akuntansi & Cloud ERP, Hal. 8) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 7–8",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan satu lawan satu dan wajib mengulang verifikasi voucher, pemetaan Chart of Accounts (CoA), penjurnalan, serta rekonsiliasi bank pada periode buku yang sama hingga seimbang.",
        indicators: [
          {
            category: "Verifikasi Dokumen Sumber",
            description:
              "Memeriksa kelengkapan, otorisasi, tanggal, dan nominal dokumen transaksi klien (faktur, kuitansi, rekening koran, bukti transfer).",
          },
          {
            category: "Pengelompokan Bukti",
            description:
              "Mengklasifikasikan bukti transaksi klien berdasarkan jenis (kas/bank, penjualan, pembelian, memorial) dan urutan kronologis.",
          },
          {
            category: "Setup Database & CoA",
            description:
              "Membantu penyiapan database klien, pemetaan Bagan Akun (Chart of Accounts), serta pengecekan saldo awal pada software akuntansi.",
          },
          {
            category: "Ketepatan Penjurnalan",
            description:
              "Menganalisis transaksi dan menginput jurnal umum/khusus dengan posisi debit-kredit dan pemilihan akun yang tepat sesuai SAK.",
          },
          {
            category: "Posting & Buku Besar",
            description:
              "Memeriksa hasil posting buku besar (General Ledger) dan buku pembantu agar saldo debit-kredit neraca saldo seimbang.",
          },
          {
            category: "Rekonsiliasi Bank",
            description:
              "Mencocokkan mutasi buku bank perusahaan dengan rekening koran serta mengidentifikasi selisih (outstanding check, deposit in transit, biaya admin).",
          },
          {
            category: "Jurnal Penyesuaian",
            description:
              "Membantu penyusunan draf jurnal penyesuaian akhir bulan (beban dibayar di muka, penyusutan, akrual) sesuai supervisi.",
          },
          {
            category: "Draf Laporan Keuangan",
            description:
              "Menghasilkan draf laporan laba rugi, neraca/posisi keuangan, dan arus kas dari sistem akuntansi/spreadsheet secara rapi.",
          },
          {
            category: "Spreadsheet & Rumus",
            description:
              "Memanfaatkan fungsi spreadsheet (SUMIF, VLOOKUP/XLOOKUP, Pivot Table) untuk memverifikasi kelengkapan data klien.",
          },
          {
            category: "NDA & Backup Data",
            description:
              "Menjaga kerahasiaan data keuangan klien (NDA) dan melakukan pencadangan (backup) file kerja secara disiplin.",
          },
          {
            category: "Telusur Bukti (Audit Trail)",
            description:
              "Memberi nomor referensi/indeks silang yang rapi pada setiap jurnal dan lampiran bukti transaksi agar mudah ditelusuri auditor.",
          },
          {
            category: "Pengecekan Neraca & K3 Kantor",
            description:
              "Memverifikasi keseimbangan debit-kredit neraca saldo pasca-penyesuaian sebelum diserahkan ke supervisor serta menerapkan ergonomi/5R kantor.",
          },
        ],
      },
      {
        code: "AK_KAP_TP2",
        title:
          "Melaksanakan administrasi perpajakan klien (identifikasi objek pajak, draf faktur/bukti potong, ekualisasi) serta asistensi Kertas Kerja Pemeriksaan (KKP) dan vouching audit.",
        description:
          "Adaptasi resmi Bidang 7 (Administrasi Perpajakan, Hal. 9) & Bidang 8 (Asisten Audit, Hal. 10) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 9–10",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan ulang identifikasi objek PPN/PPh, penyusunan rekap faktur pajak, dan prosedur vouching bukti transaksi ke KKP di bawah bimbingan senior.",
        indicators: [
          {
            category: "Identifikasi Objek Pajak",
            description:
              "Mengidentifikasi objek pajak pada transaksi klien (PPN, PPh 21, PPh 23, PPh 4 ayat 2, atau PPh Final UMKM 0,5%) secara benar.",
          },
          {
            category: "Verifikasi NPWP & Tarif",
            description:
              "Memeriksa kesesuaian identitas perpajakan lawan transaksi (NPWP/NIK) dan penerapan tarif pemotongan/pemungutan yang berlaku.",
          },
          {
            category: "Draf Faktur & Bupot",
            description:
              "Membantu menyiapkan draf rekap Faktur Pajak (e-Faktur/Coretax) atau bukti potong PPh secara rapi sebelum diperiksa supervisor.",
          },
          {
            category: "Rekap SPT & Billing",
            description:
              "Menyusun tabel rekapitulasi pajak masukan-keluaran dan membantu pengecekan nominal setor sebelum batas tanggal pelaporan.",
          },
          {
            category: "Ekualisasi Dasar",
            description:
              "Membantu mencocokkan total omzet/beban di buku besar dengan rekap faktur pajak atau bukti potong (ekualisasi sederhana).",
          },
          {
            category: "Penyiapan KKP (Audit)",
            description:
              "Melengkapi format, header, indeks, dan cross-reference pada Kertas Kerja Pemeriksaan (KKP / Audit Working Papers).",
          },
          {
            category: "Prosedur Vouching",
            description:
              "Menelusuri sampel angka pada buku besar ke dokumen sumber fisik/digital (vouching) dan menandai temuan selisih.",
          },
          {
            category: "Uji Matematis (Footing)",
            description:
              "Melakukan pemeriksaan ulang penjumlahan vertikal/horizontal (footing & cross-footing) pada daftar rincian akun klien.",
          },
          {
            category: "Pengarsipan Klien",
            description:
              "Mengarsipkan berkas pajak, bukti setor (NTPN), dan dokumentasi audit fisik/digital secara sistematis per masa & tahun buku.",
          },
          {
            category: "Integritas & Komunikasi",
            description:
              "Melaporkan setiap kejanggalan/kekurangan bukti secara objektif kepada auditor/konsultan senior dan bekerja sesuai tenggat.",
          },
          {
            category: "Ketelitian Ekualisasi Pajak",
            description:
              "Memeriksa konsistensi antara DPP pada pembukuan komersial dengan draf rekap faktur pajak/bukti potong agar meminimalkan selisih.",
          },
          {
            category: "Kerapian Pengindeksan KKP",
            description:
              "Menyusun Kertas Kerja Pemeriksaan (KKP) dan lampiran dokumen pendukung secara sistematis, lengkap indeks, dan aman dari kehilangan data.",
          },
        ],
      },
      ...buildAkTeacherObjectives("AK_KAP"),
    ],
  },

  AK_PERUSAHAAN_2026: {
    id: "AK_PERUSAHAAN_2026",
    category: "AK",
    shortTitle: "Akuntansi — Perusahaan Jasa/Dagang",
    dudiSector: "Perusahaan Jasa, Dagang, Ritel & Manufaktur (Divisi Finance)",
    pageRef: "Hal. 1–7, 24–26",
    label:
      "Akuntansi: Perusahaan Jasa/Dagang/Manufaktur — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: AK_PROGRAM,
    concentration: AK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Kas Kecil, Hal. 3), Bidang 2 (Piutang & Utang AR/AP, Hal. 4), Bidang 3 (Persediaan & Aset Tetap, Hal. 5), dan Bidang 4–5 (Biaya/Payroll & GL, Hal. 6–7), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "AK_PT_TP1",
        title:
          "Melaksanakan administrasi bukti transaksi, pengelolaan kas kecil (petty cash), serta pencatatan piutang dan utang usaha (AR/AP) perusahaan secara akurat.",
        description:
          "Adaptasi resmi Bidang 1 (Kas Kecil, Hal. 3) & Bidang 2 (AR/AP Staff, Hal. 4) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang praktik verifikasi bukti kas kecil, three-way matching tagihan vendor (PO–SJ–Invoice), dan pencatatan kartu AR/AP bersama staf finance.",
        indicators: [
          {
            category: "Verifikasi Bukti Kas",
            description:
              "Memeriksa kelengkapan, tanggal, nominal, stempel, dan tanda tangan otorisasi pada kuitansi, nota kontan, dan bukti transfer.",
          },
          {
            category: "Pengelolaan Kas Kecil",
            description:
              "Mencatat penerimaan dan pengeluaran kas kecil (metode imprest atau fluktuasi) secara tertib pada buku/voucher kas kecil.",
          },
          {
            category: "Pengisian Kembali Kas",
            description:
              "Menyusun rekap pengajuan reimbursement/pengisian kembali kas kecil beserta lampiran bukti asli yang lengkap.",
          },
          {
            category: "Cash Opname Fisik",
            description:
              "Membantu penghitungan fisik uang kas kecil (cash count) dan mencocokkannya dengan saldo catatan pembukuan.",
          },
          {
            category: "Penerbitan Invoice (AR)",
            description:
              "Menyiapkan draf faktur penjualan (invoice) berdasarkan pesanan pembelian (SO) dan surat jalan (DO) secara tepat.",
          },
          {
            category: "Three-Way Matching (AP)",
            description:
              "Memverifikasi kesesuaian tagihan/faktur vendor dengan Purchase Order (PO) dan bukti terima barang (receiving report).",
          },
          {
            category: "Kartu Piutang & Utang",
            description:
              "Memperbarui buku pembantu/kartu piutang pelanggan dan utang pemasok setiap kali terjadi transaksi atau pelunasan.",
          },
          {
            category: "Aging Schedule",
            description:
              "Membantu menyusun daftar umur piutang/utang (aging schedule) untuk memantau tagihan mendekati jatuh tempo.",
          },
          {
            category: "Pengarsipan Voucher",
            description:
              "Menata dan memberi nomor indeks voucher kas, faktur penjualan, dan faktur pembelian agar mudah ditelusuri.",
          },
          {
            category: "Ketelitian & Kerahasiaan",
            description:
              "Bekerja teliti, jujur, mematuhi tenggat pembayaran/penagihan, serta menjaga kerahasiaan data transaksi perusahaan.",
          },
          {
            category: "Pengecekan Otorisasi Voucher",
            description:
              "Memastikan seluruh bukti pengeluaran kas kecil dan tagihan AP/AR telah ditandatangani pejabat berwenang sebelum dicatat ke sistem.",
          },
          {
            category: "Rekonsiliasi Saldo & 5R",
            description:
              "Melakukan pencocokan saldo fisik kas kecil dan mutasi mutakhir setiap akhir periode kerja serta menjaga kerapian arsip dokumen.",
          },
        ],
      },
      {
        code: "AK_PT_TP2",
        title:
          "Melaksanakan pencatatan persediaan barang, inventaris aset tetap, dukungan administrasi biaya/penggajian, serta input buku besar perusahaan.",
        description:
          "Adaptasi resmi Bidang 3 (Persediaan & Aset Tetap, Hal. 5), Bidang 4 (Biaya & Payroll, Hal. 6), & Bidang 5 (Siklus & GL, Hal. 7) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5–7",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan pencatatan kartu stok FIFO/Average, penyusunan daftar penyusutan aset tetap, dan rekonsiliasi saldo buku besar dengan sub-ledger.",
        indicators: [
          {
            category: "Kartu Persediaan",
            description:
              "Mencatat mutasi barang masuk dan keluar gudang pada kartu stok/sistem (metode FIFO atau rata-rata tertimbang) secara akurat.",
          },
          {
            category: "Stock Opname",
            description:
              "Membantu pelaksanaan pemeriksaan fisik persediaan (stock opname) dan mencatat selisih antara fisik dan catatan sistem.",
          },
          {
            category: "Register Aset Tetap",
            description:
              "Memperbarui daftar inventaris aset tetap (kode aset, tanggal perolehan, lokasi, kondisi, dan nilai perolehan).",
          },
          {
            category: "Perhitungan Penyusutan",
            description:
              "Membantu menghitung tabel penyusutan aset tetap bulanan/tahunan menggunakan spreadsheet sesuai kebijakan perusahaan.",
          },
          {
            category: "Klasifikasi Biaya",
            description:
              "Mengelompokkan bukti pengeluaran biaya operasional/produksi (bahan baku, tenaga kerja, overhead/departemen) sesuai pos akun.",
          },
          {
            category: "Rekap Data Payroll",
            description:
              "Membantu merekap data dasar kehadiran/lembur/tunjangan untuk mendukung persiapan daftar gaji secara rahasia dan akurat.",
          },
          {
            category: "Input Jurnal Sistem",
            description:
              "Menginput jurnal transaksi pembelian, penjualan, kas/bank, dan memorial ke software akuntansi atau spreadsheet.",
          },
          {
            category: "Rekonsiliasi Sub-Ledger",
            description:
              "Mencocokkan total saldo kartu stok/piutang/utang dengan saldo akun kontrol di buku besar (General Ledger).",
          },
          {
            category: "Laporan Periodik",
            description:
              "Menyajikan rekapitulasi mutasi kas, stok, atau biaya bulanan yang rapi dan mudah dibaca oleh atasan.",
          },
          {
            category: "Disiplin & K3LH",
            description:
              "Menerapkan 5R di meja kerja/area gudang saat opname serta berkomunikasi sopan lintas divisi (gudang, pembelian, HR).",
          },
          {
            category: "Validasi Kartu Stok & Aset",
            description:
              "Memverifikasi kesesuaian kartu stok persediaan dan label inventaris aset tetap terhadap catatan sistem sebelum posting ke buku besar.",
          },
          {
            category: "Keselamatan & Kerahasiaan Data",
            description:
              "Mematuhi prosedur K3LH saat melakukan stok opname gudang dan menjaga kerahasiaan data biaya/penggajian perusahaan.",
          },
        ],
      },
      ...buildAkTeacherObjectives("AK_PT"),
    ],
  },

  AK_KEUANGAN_PEMDA_2026: {
    id: "AK_KEUANGAN_PEMDA_2026",
    category: "AK",
    shortTitle: "Akuntansi — Instansi / BUMD / KSP",
    dudiSector: "Instansi Pemerintah/Pemda, BUMD, BLUD & Lembaga Keuangan",
    pageRef: "Hal. 1–4, 7–9, 24–26",
    label:
      "Akuntansi: Instansi Pemerintah / BUMD / KSP — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: AK_PROGRAM,
    concentration: AK_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Kas & SPJ, Hal. 3), Bidang 2 (Verifikasi Tagihan, Hal. 4), Bidang 5–6 (Pembukuan & Aplikasi Keuangan, Hal. 7–8), dan Bidang 7 (Pajak Bendahara, Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "AK_PEMDA_TP1",
        title:
          "Melaksanakan verifikasi kelengkapan bukti pengeluaran (SPJ/voucher), pencatatan buku kas, serta pengecekan pajak transaksi instansi/lembaga keuangan.",
        description:
          "Adaptasi resmi Bidang 1 (Transaksi & Kas, Hal. 3), Bidang 2 (Tagihan, Hal. 4), & Bidang 7 (Pajak, Hal. 9) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan pemeriksaan syarat formal bukti SPJ/SPP, pemetaan kode rekening anggaran/kas, serta simulasi pengecekan PPN/PPh transaksi bendahara.",
        indicators: [
          {
            category: "Verifikasi Bukti SPJ",
            description:
              "Memeriksa kelengkapan dokumen pendukung belanja/pengeluaran (kuitansi, nota, faktur, berita acara, undangan/daftar hadir).",
          },
          {
            category: "Keabsahan & Otorisasi",
            description:
              "Memastikan setiap bukti transaksi memiliki tanggal, nominal, materai (bila dipersyaratkan), stempel, dan tanda tangan pejabat berwenang.",
          },
          {
            category: "Kesesuaian Kode Rekening",
            description:
              "Mengelompokkan bukti penerimaan dan pengeluaran sesuai kode rekening/pos anggaran atau bagan akun lembaga.",
          },
          {
            category: "Pencatatan Buku Kas",
            description:
              "Membantu pencatatan mutasi penerimaan dan pengeluaran pada Buku Kas Umum (BKU) atau buku pembantu kas/bank.",
          },
          {
            category: "Pengecekan Pagu/Saldo",
            description:
              "Membantu mencocokkan nilai pengajuan pembayaran dengan sisa anggaran/pagu atau saldo kas yang tersedia.",
          },
          {
            category: "Verifikasi Pajak Belanja",
            description:
              "Mengidentifikasi kewajiban pemungutan/pemotongan pajak (PPN, PPh 21/22/23) pada bukti transaksi belanja barang/jasa.",
          },
          {
            category: "Register SPP/SPM/Voucher",
            description:
              "Mencatat nomor dan status surat permintaan pembayaran/voucher keluar secara kronologis pada buku register.",
          },
          {
            category: "Penelusuran Selisih Bukti",
            description:
              "Menandai dan melaporkan secara tertulis jika ditemukan bukti kurang lengkap, tidak terbaca, atau salah hitung.",
          },
          {
            category: "Tata Berkas SPJ",
            description:
              "Menyusun, melubangi, menamai ordner, dan mengarsipkan bundel SPJ/voucher per bulan dan kegiatan secara rapi.",
          },
          {
            category: "Akuntabilitas & Etika",
            description:
              "Menjaga integritas, kerahasiaan dokumen keuangan negara/lembaga, serta disiplin jam kerja dan etika pelayanan.",
          },
          {
            category: "Akurasi Klasifikasi Akun Belanja",
            description:
              "Memeriksa ketepatan kode rekening/sub-kegiatan dan kewajaran bukti dukung kuitansi/nota pada berkas SPJ sebelum diverifikasi.",
          },
          {
            category: "Pengarsipan Berkas SPJ Tertib",
            description:
              "Menata bundel SPJ dan bukti setor pajak ke dalam arsip kronologis berindeks sesuai regulasi pemeriksaan instansi.",
          },
        ],
      },
      {
        code: "AK_PEMDA_TP2",
        title:
          "Melaksanakan penginputan transaksi ke aplikasi keuangan, rekonsiliasi saldo kas/bank dan inventaris aset, serta penyusunan rekap realisasi laporan berkala.",
        description:
          "Adaptasi resmi Bidang 3 (Aset, Hal. 5), Bidang 5 (Buku Besar, Hal. 7), & Bidang 6 (Komputer Akuntansi, Hal. 8) Panduan PKL Akuntansi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5, 7–8",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang latihan input data keuangan ke spreadsheet/aplikasi, rekonsiliasi rekening koran, dan rekap realisasi anggaran bersama pembimbing lapangan.",
        indicators: [
          {
            category: "Input Aplikasi Keuangan",
            description:
              "Membantu penginputan transaksi pada aplikasi keuangan/akuntansi instansi atau spreadsheet secara akurat di bawah supervisi.",
          },
          {
            category: "Rekap Realisasi Anggaran",
            description:
              "Menyusun tabel perbandingan anggaran dan realisasi belanja/pendapatan bulanan beserta persentase serapannya.",
          },
          {
            category: "Rekonsiliasi Bank",
            description:
              "Mencocokkan catatan buku bank dengan rekening koran bulanan untuk memastikan tidak ada transaksi terlewat.",
          },
          {
            category: "Rekonsiliasi Bukti Pajak",
            description:
              "Mencocokkan rekap potongan pajak pada BKU dengan bukti setor pajak (kode billing/NTPN).",
          },
          {
            category: "Kartu Inventaris Aset",
            description:
              "Membantu pemutakhiran data barang milik daerah/lembaga (kode barang, lokasi ruangan, kondisi, tahun perolehan).",
          },
          {
            category: "Pencatatan Persediaan ATK",
            description:
              "Mencatat penerimaan dan pemakaian barang pakai habis/ATK pada kartu persediaan untuk mendukung laporan stok.",
          },
          {
            category: "Uji Ketepatan Angka",
            description:
              "Memeriksa kembali rumus penjumlahan dan keseimbangan kolom debit-kredit pada laporan rekap sebelum diserahkan.",
          },
          {
            category: "Digitalisasi Arsip",
            description:
              "Memindai (scan) dokumen pertanggungjawaban dan menyimpannya dalam folder digital terstruktur.",
          },
          {
            category: "Ketepatan Tenggat",
            description:
              "Menyelesaikan tugas rekapitulasi tutup buku bulanan tepat waktu sesuai jadwal pelaporan unit kerja.",
          },
          {
            category: "Kolaborasi & K3LH",
            description:
              "Berkomunikasi santun dengan unit kerja/bendahara pembantu dan menjaga kerapian serta keselamatan ruang kerja.",
          },
          {
            category: "Validasi Rekap Realisasi & Aset",
            description:
              "Melakukan cek silang angka realisasi anggaran dan mutasi aset antar-dokumen laporan sebelum diserahkan kepada pejabat penatausahaan.",
          },
          {
            category: "Backup Data & Kepatuhan Jadwal",
            description:
              "Menyelesaikan input transaksi aplikasi keuangan tepat waktu sebelum batas pelaporan bulanan serta mencadangkan berkas kerja secara aman.",
          },
        ],
      },
      ...buildAkTeacherObjectives("AK_PEMDA"),
    ],
  },

  // --------------------------------------------------------------------------
  // BISNIS DIGITAL (3 Bidang DUDI)
  // --------------------------------------------------------------------------
  BD_AGENSI_2026: {
    id: "BD_AGENSI_2026",
    category: "BD",
    shortTitle: "Bisnis Digital — Agensi Digital",
    dudiSector: "Agensi Pemasaran Digital, Media Sosial & Creative Hub",
    pageRef: "Hal. 1–5, 7, 24–26",
    label:
      "Bisnis Digital: Agensi Pemasaran Digital — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BD_PROGRAM,
    concentration: BD_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Social Media, Hal. 3), Bidang 2 (Content Creator/Copywriter, Hal. 4), Bidang 3 (Digital Branding, Hal. 5), dan Bidang 5 (Performance Ads & SEO/SEM, Hal. 7), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "BD_AG_TP1",
        title:
          "Merencanakan kalender editorial serta memproduksi konten digital (visual feed, video pendek, dan copywriting persuasif) sesuai brand guideline klien.",
        description:
          "Adaptasi resmi Bidang 1 (Social Media, Hal. 3), Bidang 2 (Content Creator/Copywriter, Hal. 4), & Bidang 3 (Digital Branding, Hal. 5) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–5",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan satu lawan satu dan wajib mengulang produksi 1 paket konten (brief, copy AIDA/PAS, visual/reel) hingga memenuhi brand guideline agensi.",
        indicators: [
          {
            category: "Riset Brand & Audiens",
            description:
              "Mengidentifikasi identitas brand, Unique Selling Proposition (USP), target audiens, serta tren konten relevan berdasarkan brief klien.",
          },
          {
            category: "Content Plan & Pillar",
            description:
              "Menyusun ide konten terstruktur ke dalam content pillar (edukasi, promosi, interaksi, testimoni) dan kalender editorial mingguan.",
          },
          {
            category: "Naskah & Storyboard",
            description:
              "Membuat naskah video pendek (hook–body–CTA) dan storyboard sederhana yang jelas sebelum produksi.",
          },
          {
            category: "Copywriting Persuasif",
            description:
              "Menulis caption dan headline persuasif dengan formula copywriting (AIDA/PAS), tata bahasa tepat, dan Call to Action (CTA) jelas.",
          },
          {
            category: "Produksi Visual/Foto",
            description:
              "Memproduksi desain visual/carousel atau foto produk yang tajam, proporsional, dan selaras palet warna/tipografi brand.",
          },
          {
            category: "Editing Video Pendek",
            description:
              "Menyunting video pendek (Reels/TikTok/Shorts) dengan ritme pemotongan rapi, teks subtitle terbaca, dan audio jernih bebas hak cipta.",
          },
          {
            category: "Keselarasan Format",
            description:
              "Menyesuaikan rasio aspek, resolusi, dan safe area aset untuk masing-masing platform (1:1, 4:5, 9:16).",
          },
          {
            category: "Manajemen Aset & Revisi",
            description:
              "Menyimpan file mentah/ekspor di cloud dengan penamaan rapi serta menindaklanjuti catatan revisi tepat waktu.",
          },
          {
            category: "Etika & Hak Cipta",
            description:
              "Menggunakan aset/font/musik legal, menghindari klaim menyesatkan, dan menjaga kerahasiaan (NDA) proyek klien.",
          },
          {
            category: "Publikasi Terjadwal",
            description:
              "Mengunggah atau menjadwalkan konten sesuai jam tayang, tagar relevan, dan pengecekan ulang bebas typo.",
          },
          {
            category: "Konsistensi Brand & Hak Cipta",
            description:
              "Memastikan palet warna, tipografi, tone of voice, serta musik/aset visual kampanye bebas pelanggaran hak cipta dan sesuai brand guideline.",
          },
          {
            category: "Backup Aset & Dokumentasi Klien",
            description:
              "Menyimpan master file desain, video raw, dan kalender konten di cloud folder agensi agar mudah diaudit oleh tim maupun klien.",
          },
        ],
      },
      {
        code: "BD_AG_TP2",
        title:
          "Melaksanakan riset kata kunci SEO/SEM, asistensi kampanye iklan digital (Meta/Google/TikTok Ads), interaksi audiens, serta pelaporan analitik performa.",
        description:
          "Adaptasi resmi Bidang 1 (Social Media Insight, Hal. 3) & Bidang 5 (Performance Ads & SEO/SEM, Hal. 7) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 7",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan ulang riset keyword, pembacaan metrik dasar (reach, ER, CTR, ROAS), dan penyusunan slide laporan performa kampanye bersama supervisor.",
        indicators: [
          {
            category: "Riset Kata Kunci",
            description:
              "Melakukan riset kata kunci (keyword research) organik dan berbayar sesuai niat pencarian audiens target.",
          },
          {
            category: "Optimasi SEO Dasar",
            description:
              "Menerapkan penempatan kata kunci pada judul, caption, alt-text, bio profil, atau artikel/landing page klien.",
          },
          {
            category: "Segmentasi Audiens",
            description:
              "Menyusun draf profil segmentasi audiens iklan berdasarkan demografi, lokasi, minat, dan perilaku konsumen.",
          },
          {
            category: "Persiapan Kampanye Ads",
            description:
              "Membantu penyiapan struktur draf kampanye iklan (tujuan, ad creative, ad copy, tautan UTM) di bawah supervisi media buyer.",
          },
          {
            category: "Pengujian Variasi (A/B)",
            description:
              "Menyiapkan minimal dua variasi visual/headline untuk kebutuhan uji performa (A/B testing) kampanye.",
          },
          {
            category: "Community Management",
            description:
              "Membalas komentar/DM audiens secara sopan, responsif, dan sesuai tone of voice brand klien.",
          },
          {
            category: "Monitoring Kompetitor",
            description:
              "Mencatat ringkasan aktivitas promosi, format konten, dan penawaran kompetitor secara berkala.",
          },
          {
            category: "Ekstraksi Data Metrik",
            description:
              "Mengumpulkan data performa (reach, impression, engagement rate, CTR, CPC, leads/konversi) dari dashboard insight secara akurat.",
          },
          {
            category: "Laporan Analitik",
            description:
              "Menyusun laporan performa mingguan/bulanan disertai visual grafik/tabel sederhana dan catatan rekomendasi perbaikan.",
          },
          {
            category: "Komunikasi & Tenggat",
            description:
              "Mempresentasikan progres kampanye secara jujur kepada tim agensi dan menyelesaikan tugas sesuai deadline.",
          },
          {
            category: "Verifikasi Pixel & Tracking Link",
            description:
              "Memastikan UTM parameter, pixel/conversion event, dan tautan tujuan iklan berfungsi normal sebelum kampanye dijalankan.",
          },
          {
            category: "Kepatuhan Kebijakan Iklan & NDA",
            description:
              "Mematuhi pedoman komunitas/kebijakan periklanan platform serta menjaga kerahasiaan data anggaran dan akun bisnis klien.",
          },
        ],
      },
      ...buildBdTeacherObjectives("BD_AG"),
    ],
  },

  BD_ECOMMERCE_2026: {
    id: "BD_ECOMMERCE_2026",
    category: "BD",
    shortTitle: "Bisnis Digital — E-Commerce / Enabler",
    dudiSector: "Marketplace Store, Brand Enabler & Live Commerce Studio",
    pageRef: "Hal. 1–2, 6, 8–9, 24–26",
    label:
      "Bisnis Digital: E-Commerce / Marketplace — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BD_PROGRAM,
    concentration: BD_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 4 (E-Commerce/Marketplace Store, Hal. 6), Bidang 6 (Live Streaming Commerce, Hal. 8), dan Bidang 7 (CS Online & CRM, Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "BD_EC_TP1",
        title:
          "Mengelola operasional toko daring dan marketplace (optimasi listing produk, katalog visual, harga/promo, serta dekorasi etalase) berorientasi konversi.",
        description:
          "Adaptasi resmi Bidang 4 (E-Commerce / Marketplace Store Specialist, Hal. 6) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang praktik optimasi 5 listing produk (judul SEO, atribut, foto/frame, varian, berat pengiriman) hingga lulus cek kualitas supervisor.",
        indicators: [
          {
            category: "Pengaturan Toko",
            description:
              "Memahami dan membantu pengaturan profil toko, jam operasional, opsi pengiriman, dan kategori etalase di marketplace (Shopee/Tokopedia/TikTok Shop).",
          },
          {
            category: "Judul SEO Produk",
            description:
              "Menyusun judul produk mengandung kata kunci relevan, merek, tipe, dan spesifikasi tanpa spam.",
          },
          {
            category: "Deskripsi & Atribut",
            description:
              "Mengisi deskripsi persuasif, spesifikasi lengkap, ukuran, cara pakai, dan atribut wajib produk secara akurat.",
          },
          {
            category: "Katalog Visual Produk",
            description:
              "Mengunggah foto/video produk beresolusi baik dengan bingkai/badge promo rapi sesuai ketentuan platform.",
          },
          {
            category: "Pengaturan SKU & Varian",
            description:
              "Menginput kode SKU, variasi (warna/ukuran), harga, dan stok awal tanpa kesalahan input.",
          },
          {
            category: "Berat & Dimensi Paket",
            description:
              "Memasukkan data berat dan dimensi produk kemasan secara presisi agar ongkos kirim tidak selisih.",
          },
          {
            category: "Dekorasi Etalase",
            description:
              "Menata banner toko, kategori unggulan, dan produk rekomendasi agar tampilan etalase menarik di perangkat seluler.",
          },
          {
            category: "Pengaturan Promo & Voucher",
            description:
              "Membantu pembuatan draf voucher toko, paket bundling, diskon coret, atau flash sale sesuai persetujuan margin supervisor.",
          },
          {
            category: "Pembaruan Stok & Katalog",
            description:
              "Memperbarui ketersediaan stok harian dan menonaktifkan produk kosong guna mencegah pembatalan otomatis.",
          },
          {
            category: "Evaluasi Metrik Toko",
            description:
              "Mencatat statistik kunjungan, tingkat konversi, produk terlaris, dan skor kesehatan toko secara berkala.",
          },
          {
            category: "Akurasi Harga, Stok & Promo",
            description:
              "Memastikan harga jual, masa aktif voucher/flash sale, serta ketersediaan varian SKU marketplace selalu sinkron dengan data gudang.",
          },
          {
            category: "Kualitas Foto & Deskripsi SEO",
            description:
              "Melakukan pemeriksaan ulang kejernihan foto utama, kelengkapan spesifikasi produk, serta kata kunci judul sesuai kebijakan marketplace.",
          },
        ],
      },
      {
        code: "BD_EC_TP2",
        title:
          "Melaksanakan produksi siaran langsung (Live Streaming Commerce), pelayanan pelanggan daring (CS Online), penanganan komplain, dan pencatatan database CRM.",
        description:
          "Adaptasi resmi Bidang 6 (Live Streaming Commerce, Hal. 8) & Bidang 7 (CS Online & CRM, Hal. 9) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 8–9",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan simulasi rundown live streaming (host/operator), teknik respons chat cepat sesuai SLA, dan eskalasi komplain retur yang tepat.",
        indicators: [
          {
            category: "Rundown & Hero Product",
            description:
              "Menyusun rundown sesi live, daftar produk unggulan (hero product), etalase keranjang, dan skema promo khusus live.",
          },
          {
            category: "Setup Studio Live",
            description:
              "Menyiapkan pencahayaan, mikrofon, posisi kamera, koneksi internet, serta properti produk secara rapi dan aman (K3 listrik).",
          },
          {
            category: "Eksekusi Host / Operator",
            description:
              "Menjalankan peran host (penyampaian energik, product knowledge jelas) atau operator (pin produk, pantau komentar, trigger voucher) dengan sigap.",
          },
          {
            category: "Kepatuhan Aturan Live",
            description:
              "Mematuhi panduan komunitas platform agar sesi live bebas pelanggaran/pembatasan akun (shadowban).",
          },
          {
            category: "Kecepatan Respons Chat",
            description:
              "Merespons chat marketplace, WhatsApp Business, dan DM pelanggan dengan cepat sesuai target SLA toko.",
          },
          {
            category: "Komunikasi & Upselling",
            description:
              "Menggunakan bahasa sopan, ramah, persuasif, serta merekomendasikan produk pelengkap (cross-selling/upselling) secara tepat.",
          },
          {
            category: "Penanganan Komplain",
            description:
              "Menerima keluhan/retur dengan tenang, memverifikasi bukti video unboxing/foto, dan meneruskan eskalasi sesuai SOP.",
          },
          {
            category: "Ulasan & Rating Toko",
            description:
              "Membalas ulasan pelanggan secara profesional dan melaporkan ulasan negatif sebagai bahan evaluasi produk/pengemasan.",
          },
          {
            category: "Pencatatan CRM",
            description:
              "Memperbarui daftar pelanggan, label chat, dan riwayat interaksi/komplain dengan tetap menjaga privasi data pembeli.",
          },
          {
            category: "Evaluasi Sesi Live",
            description:
              "Merekap data penonton, durasi tonton, jumlah pesanan, dan GMV pasca-live untuk dilaporkan ke supervisor.",
          },
          {
            category: "Etika Respon Cepat & Eskalasi",
            description:
              "Menjawab pertanyaan atau komplain pelanggan dengan bahasa empatik, sesuai SLA waktu balas toko, serta mengeskalasikan kasus retur berat ke supervisor.",
          },
          {
            category: "Kerapian Set Studio & K3 Listrik",
            description:
              "Memeriksa keamanan kabel lampu/ringlight sebelum siaran live serta merapikan produk display dan peralatan studio setelah selesai.",
          },
        ],
      },
      ...buildBdTeacherObjectives("BD_EC"),
    ],
  },

  BD_OMNICHANNEL_2026: {
    id: "BD_OMNICHANNEL_2026",
    category: "BD",
    shortTitle: "Bisnis Digital — Ritel Omnichannel",
    dudiSector: "Divisi Digital Ritel, Korporasi UMKM & Order Fulfillment",
    pageRef: "Hal. 1–3, 5, 9–10, 24–26",
    label:
      "Bisnis Digital: Ritel / Korporasi Omnichannel — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: BD_PROGRAM,
    concentration: BD_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 & 3 (Branding/Promosi Digital, Hal. 3 & 5), Bidang 7 (CS Online & CRM, Hal. 9), dan Bidang 8 (Digital Operation & Order Fulfillment, Hal. 10), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "BD_OM_TP1",
        title:
          "Melaksanakan pemrosesan pesanan lintas kanal daring (order fulfillment), pencetakan resi, quality control pengemasan, serah terima kurir, dan sinkronisasi stok.",
        description:
          "Adaptasi resmi Bidang 8 (Digital Operation & Order Fulfillment Admin, Hal. 10) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 10",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang alur picking–checking–packing, pencocokan label resi (AWB), dan rekap manifest serah terima kurir hingga nol kesalahan kirim.",
        indicators: [
          {
            category: "Verifikasi Pesanan Masuk",
            description:
              "Memeriksa pesanan masuk lintas kanal (marketplace, webstore, WhatsApp) beserta status pembayaran sebelum diproses.",
          },
          {
            category: "Cetak Resi (AWB)",
            description:
              "Mencetak daftar ambil (picking list) dan label resi pengiriman (Airway Bill) secara rapi dan bebas duplikasi.",
          },
          {
            category: "Pengambilan Barang",
            description:
              "Mengambil barang dari rak sesuai kode SKU, varian, jumlah, dan prinsip FEFO/FIFO untuk produk bertanggal kedaluwarsa.",
          },
          {
            category: "Double Check Pesanan",
            description:
              "Memeriksa kondisi fisik, kelengkapan aksesoris/bonus, dan kesesuaian item dengan resi sebelum dikemas.",
          },
          {
            category: "Standar Pengemasan",
            description:
              "Mengemas paket dengan pelindung sesuai karakteristik barang (bubble wrap/kardus/segel fragile) secara rapi dan efisien.",
          },
          {
            category: "Pelabelan Paket",
            description:
              "Menempelkan label resi di sisi rata yang mudah dipindai barcode-nya dan mencocokkan nama penerima tanpa tertukar.",
          },
          {
            category: "Handover Kurir",
            description:
              "Melakukan pemindaian/penghitungan jumlah paket per ekspedisi serta meminta tanda tangan manifest serah terima kurir.",
          },
          {
            category: "Pembaruan Stok Omnichannel",
            description:
              "Mencatat mutasi keluar/masuk serta membantu sinkronisasi stok antara toko fisik dan kanal daring.",
          },
          {
            category: "Penanganan Retur/RTS",
            description:
              "Menerima, mendokumentasikan, dan melaporkan paket retur/Return to Seller (RTS) ke admin operasional.",
          },
          {
            category: "5R & K3 Area Packing",
            description:
              "Menjaga kebersihan area packing, keamanan alat potong (cutter/tape dispenser), serta ketepatan waktu cut-off pengiriman.",
          },
          {
            category: "Verifikasi Barcode & Resi Ganda",
            description:
              "Melakukan pemindaian barcode/pencocokan nomor resi dan daftar item sebelum paket disegel guna mencegah kesalahan pengiriman (wrong item).",
          },
          {
            category: "Standar Keamanan Paket & Bukti",
            description:
              "Mendokumentasikan foto/video proses packing untuk produk rentan rusak (fragile) dan menjaga keutuhan segel kemasan hingga diserahkan ke kurir.",
          },
        ],
      },
      {
        code: "BD_OM_TP2",
        title:
          "Melaksanakan konten promosi katalog ritel, pembaruan kanal media sosial/Google Business, pelayanan chat pelanggan (CRM), serta rekap penjualan omnichannel.",
        description:
          "Adaptasi resmi Bidang 1 & 3 (Konten & Visual Produk, Hal. 3 & 5) serta Bidang 7 (CS Online & CRM, Hal. 9) Panduan PKL Bisnis Digital 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 5, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan pembuatan katalog promo harian, respons pesan pelanggan WhatsApp Business, serta penyusunan rekap penjualan harian lintas kanal.",
        indicators: [
          {
            category: "Foto Katalog Cepat",
            description:
              "Memotret produk baru atau promo toko dengan pencahayaan terang, latar bersih, dan sudut informatif.",
          },
          {
            category: "Desain Materi Promo",
            description:
              "Membuat poster/story promo digital, daftar harga, atau katalog WhatsApp selaras identitas visual usaha.",
          },
          {
            category: "Publikasi Kanal Lokal",
            description:
              "Memperbarui postingan media sosial, WhatsApp Status/Catalog, atau info jam buka/promo di Google Business Profile.",
          },
          {
            category: "Copywriting Penawaran",
            description:
              "Menulis keterangan promo, harga, syarat ketentuan, dan ajakan beli/kunjung toko secara jelas bebas salah ketik.",
          },
          {
            category: "Layanan Chat Omnichannel",
            description:
              "Menjawab pertanyaan ketersediaan stok, harga, dan lokasi toko via WhatsApp/DM/chat marketplace secara ramah dan cepat.",
          },
          {
            category: "Broadcast & Follow-Up",
            description:
              "Membantu pengiriman info promo terarah/follow-up pelanggan dengan etika anti-spam sesuai arahan supervisor.",
          },
          {
            category: "Integrasi Transaksi",
            description:
              "Membantu pencatatan pesanan daring ke sistem kasir/POS toko atau lembar rekap transaksi harian secara akurat.",
          },
          {
            category: "Pencatatan Feedback",
            description:
              "Merekap pertanyaan berulang, saran, dan keluhan pelanggan untuk perbaikan layanan ritel.",
          },
          {
            category: "Rekap Penjualan Harian",
            description:
              "Menyusun rekap jumlah pesanan, omzet per kanal, dan status pembayaran (COD/transfer/QRIS) di akhir shift.",
          },
          {
            category: "Etika & Privasi Data",
            description:
              "Menjaga kerahasiaan nomor kontak/alamat pelanggan dan bekerja sama harmonis dengan tim toko/gudang.",
          },
          {
            category: "Sinkronisasi Promo Offline-Online",
            description:
              "Memastikan ketersediaan stok etalase toko dan informasi promo lintas kanal (toko fisik, WhatsApp Business, marketplace) tersampaikan konsisten.",
          },
          {
            category: "Tertib Pencatatan Lead & Feedback",
            description:
              "Merekap data umpan balik pelanggan maupun prospek pembeli pada CRM secara akurat untuk mendukung tindak lanjut penjualan.",
          },
        ],
      },
      ...buildBdTeacherObjectives("BD_OM"),
    ],
  },

  // --------------------------------------------------------------------------
  // MANAJEMEN PERKANTORAN (3 Bidang DUDI)
  // --------------------------------------------------------------------------
  MP_KORPORASI_2026: {
    id: "MP_KORPORASI_2026",
    category: "MP",
    shortTitle: "Perkantoran — Korporasi / BUMN",
    dudiSector: "Perusahaan Swasta, BUMN & Kantor Cabang Korporasi",
    pageRef: "Hal. 1–7, 23–24",
    label:
      "Manajemen Perkantoran: Korporasi / BUMN — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: MP_PROGRAM,
    concentration: MP_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Front Office, Hal. 3), Bidang 2 (Secretary/Agenda, Hal. 4), Bidang 3 (Document Controller & Arsip, Hal. 5), dan Bidang 4–5 (GA/HR Admin, Hal. 6–7), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 23–24).",
    objectives: [
      {
        code: "MP_KORP_TP1",
        title:
          "Melaksanakan layanan Front Office/resepsionis, penanganan telepon/tamu, dukungan agenda pimpinan (kesekretariatan), serta penyiapan rapat korporasi secara profesional.",
        description:
          "Adaptasi resmi Bidang 1 (Front Office, Hal. 3), Bidang 2 (Secretary, Hal. 4), & Bidang 4 (GA/Operasional Kantor, Hal. 6) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4, 6",
        isVerbatim: false,
        defaultFollowUp:
          "Simulasi ulang etiket penerimaan tamu/telepon, pengelolaan kalender digital, dan penulisan notula rapat bersama pembimbing kantor.",
        indicators: [
          {
            category: "Grooming & Etiket",
            description:
              "Berpenampilan rapi sesuai standar korporasi serta menerapkan salam, senyum, sapa, dan sikap tubuh profesional.",
          },
          {
            category: "Registrasi Tamu (VMS)",
            description:
              "Memverifikasi identitas dan keperluan tamu serta mencatatnya pada buku tamu fisik/digital (Visitor Management System).",
          },
          {
            category: "Penanganan Telepon",
            description:
              "Menerima, mencatat pesan telepon secara lengkap (LPT), dan menyambungkan panggilan kepada pihak terkait sesuai etiket.",
          },
          {
            category: "Penerimaan Paket/Surat",
            description:
              "Menerima surat/paket kurir, mencatat buku ekspedisi penerimaan, dan mendistribusikannya tepat sasaran.",
          },
          {
            category: "Pengelolaan Agenda",
            description:
              "Membantu pencatatan dan pengingat jadwal kegiatan pimpinan melalui Google Calendar / Microsoft Outlook.",
          },
          {
            category: "Draf Korespondensi",
            description:
              "Menyusun draf surat bisnis, memo internal, atau surel (email) formal dengan tata bahasa baku dan format rapi.",
          },
          {
            category: "Persiapan Rapat",
            description:
              "Menyiapkan ruang rapat, daftar hadir, bahan paparan, konsumsi, serta perangkat rapat (proyektor/tautan daring).",
          },
          {
            category: "Notula Rapat",
            description:
              "Mencatat pokok pembahasan, keputusan, penanggung jawab, dan tindak lanjut rapat ke dalam notula sederhana.",
          },
          {
            category: "Operasional Mesin Kantor",
            description:
              "Mengoperasikan peralatan kantor (printer multifungsi, scanner, fotokopi, paper shredder) secara benar dan aman.",
          },
          {
            category: "Kerahasiaan & K3LH",
            description:
              "Menjaga kerahasiaan informasi tamu/pimpinan, kebersihan meja resepsionis (5R), serta keselamatan ruang kerja.",
          },
          {
            category: "Buku Tamu & Penerusan Pesan",
            description:
              "Mencatat identitas tamu, keperluan, jam masuk/keluar, serta meneruskan pesan masuk kepada pejabat tujuan secara lengkap dan tepat waktu.",
          },
          {
            category: "Kesiapan Ruang & Perlengkapan Rapat",
            description:
              "Memeriksa kesiapan perangkat presentasi (proyektor/audio/konsumsi/daftar hadir) serta merapikan kembali ruang rapat setelah digunakan.",
          },
        ],
      },
      {
        code: "MP_KORP_TP2",
        title:
          "Mengelola alur dokumen korporasi, surat masuk/keluar, pengarsipan fisik dan elektronik (DMS/E-Office), serta asistensi administrasi General Affair / HR.",
        description:
          "Adaptasi resmi Bidang 3 (Document Controller & Records, Hal. 5) & Bidang 4–5 (GA & HR Admin, Hal. 6–7) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5–7",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan satu lawan satu dan wajib mengulang registrasi surat, klasifikasi arsip, serta penamaan file digital DMS hingga mudah ditelusuri kembali.",
        indicators: [
          {
            category: "Registrasi Surat Masuk",
            description:
              "Mencatat surat/dokumen masuk, memberi nomor agenda, dan melampirkan lembar disposisi sesuai SOP.",
          },
          {
            category: "Penomoran Surat Keluar",
            description:
              "Memverifikasi format tata naskah, memberikan nomor surat keluar sesuai kode unit, dan mencatat buku ekspedisi.",
          },
          {
            category: "Klasifikasi Arsip",
            description:
              "Mengelompokkan dokumen berdasarkan sistem penyimpanan yang berlaku (abjad, kronologis, subjek/masalah, nomor, atau wilayah).",
          },
          {
            category: "Pemberkasan Fisik",
            description:
              "Menata dokumen ke dalam map/ordner lengkap dengan label punggung, guide, dan indeks yang rapi.",
          },
          {
            category: "Alih Media Digital",
            description:
              "Memindai (scanning) dokumen fisik dengan resolusi terbaca, posisi tegak, dan ukuran file proporsional.",
          },
          {
            category: "Penamaan File & DMS",
            description:
              "Mengunggah arsip elektronik ke folder cloud/DMS/E-Office dengan konvensi penamaan file baku dan mudah dicari.",
          },
          {
            category: "Temu Kembali Arsip",
            description:
              "Menemukan kembali dokumen fisik atau digital yang diminta atasan secara cepat dan mencatat peminjaman arsip.",
          },
          {
            category: "Asistensi Stok ATK (GA)",
            description:
              "Membantu pencatatan permintaan, penerimaan, dan kartu stok alat tulis kantor/perlengkapan kerja.",
          },
          {
            category: "Asistensi Data HR",
            description:
              "Membantu rekapitulasi absensi, form cuti/lembur, atau kelengkapan berkas administrasi karyawan (menjaga privasi data).",
          },
          {
            category: "Ketelitian & Kolaborasi",
            description:
              "Menyelesaikan pekerjaan tepat waktu, memeriksa ulang dokumen sebelum distribusi, dan bekerja sama lintas unit.",
          },
          {
            category: "Ketelitian Penomoran & Indeks Arsip",
            description:
              "Memastikan penomoran surat keluar, kartu kendali, serta kode klasifikasi map arsip digital/fisik sesuai standar tata kelola korporasi.",
          },
          {
            category: "Kepatuhan Retensi & K3 Perkantoran",
            description:
              "Memilah dokumen aktif/inaktif sesuai jadwal retensi, menjaga keamanan mesin penghancur/printer, dan menerapkan ergonomi kerja kantor.",
          },
        ],
      },
      ...buildMpTeacherObjectives("MP_KORP"),
    ],
  },

  MP_PEMERINTAH_2026: {
    id: "MP_PEMERINTAH_2026",
    category: "MP",
    shortTitle: "Perkantoran — Instansi Pemerintah",
    dudiSector: "Dinas/Pemda, Kecamatan, PTSP, Sekolah & Lembaga Publik",
    pageRef: "Hal. 1–5, 9, 23–24",
    label:
      "Manajemen Perkantoran: Instansi Pemerintah / Pemda — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: MP_PROGRAM,
    concentration: MP_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Layanan Publik/PTSP, Hal. 3), Bidang 3 (Tata Naskah E-Office/Srikandi & Arsip, Hal. 5), dan Bidang 7 (Humas, Protokol & Kegiatan, Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 23–24).",
    objectives: [
      {
        code: "MP_PEM_TP1",
        title:
          "Melaksanakan tata naskah dinas, registrasi & disposisi surat masuk/keluar (E-Office/Srikandi), serta pemberkasan arsip dinamis fisik dan elektronik instansi.",
        description:
          "Adaptasi resmi Bidang 3 (Document Controller & Records Management, Hal. 5) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang latihan pengecekan format tata naskah dinas, kode klasifikasi arsip pemerintah, dan penginputan agenda surat masuk/keluar bersama arsiparis.",
        indicators: [
          {
            category: "Penerimaan Surat Dinas",
            description:
              "Menerima, menyortir, dan mencatat surat dinas masuk (fisik maupun elektronik) pada buku agenda/aplikasi E-Office.",
          },
          {
            category: "Lembar Disposisi",
            description:
              "Melampirkan lembar disposisi secara rapi dan mendistribusikan surat kepada pimpinan/bidang sesuai arahan disposisi.",
          },
          {
            category: "Format Tata Naskah Dinas",
            description:
              "Menyusun draf surat dinas, undangan, nota dinas, atau surat tugas sesuai pedoman tata naskah dinas yang berlaku.",
          },
          {
            category: "Penomoran & Stempel",
            description:
              "Mencocokkan kode klasifikasi surat keluar, mencatat buku nomor surat, dan memeriksa kelengkapan paraf/stempel.",
          },
          {
            category: "Pengiriman & Ekspedisi",
            description:
              "Mencatat pengiriman surat keluar pada buku ekspedisi dan memastikan tanda terima pengantaran terdokumentasi.",
          },
          {
            category: "Asistensi E-Office/Srikandi",
            description:
              "Membantu penginputan metadata surat dan unggah lampiran PDF pada sistem E-Office (seperti Srikandi) di bawah supervisi.",
          },
          {
            category: "Klasifikasi & Pemberkasan",
            description:
              "Mengelompokkan arsip aktif berdasarkan kode klasifikasi masalah dan tahun pada boks/ordner berlabel standar.",
          },
          {
            category: "Alih Media Arsip",
            description:
              "Memindai naskah dinas penting ke format PDF terbaca dengan penamaan file seragam dan sistematis.",
          },
          {
            category: "Temu Kembali Arsip",
            description:
              "Menemukan arsip fisik/digital yang diminta pegawai dengan cepat serta mencatat kartu peminjaman berkas.",
          },
          {
            category: "Kerahasiaan Naskah",
            description:
              "Membedakan penanganan surat biasa, penting, dan rahasia serta tidak menyebarkan dokumen dinas ke pihak luar.",
          },
          {
            category: "Verifikasi Tata Naskah Dinas",
            description:
              "Memeriksa kelengkapan kop dinas, nomor surat, lampiran, dan paraf hierarki sebelum naskah diajukan untuk tanda tangan pimpinan.",
          },
          {
            category: "Pencatatan Disposisi & Retensi Arsip",
            description:
              "Mencatat lembar disposisi pimpinan secara akurat pada buku kendali/sistem Srikandi serta menata boks arsip sesuai kode klasifikasi.",
          },
        ],
      },
      {
        code: "MP_PEM_TP2",
        title:
          "Melaksanakan layanan publik/front office (PTSP/loket informasi), dukungan kegiatan rapat/keprotokolan, dokumentasi humas, serta rekap data administrasi instansi.",
        description:
          "Adaptasi resmi Bidang 1 (Front Office, Hal. 3), Bidang 2 (Agenda, Hal. 4), & Bidang 7 (Humas, Protokol & Event, Hal. 9) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan praktik pelayanan prima loket informasi publik, checklist keprotokolan rapat/acara dinas, dan pengolahan data spreadsheet.",
        indicators: [
          {
            category: "Layanan Prima Publik",
            description:
              "Menyambut masyarakat/tamu dinas dengan ramah, sopan, setara (non-diskriminatif), dan berpenampilan rapi sesuai aturan instansi.",
          },
          {
            category: "Informasi & Arah Layanan",
            description:
              "Memberikan informasi dasar alur loket/persyaratan layanan secara jelas dan mengarahkan tamu ke bidang yang tepat.",
          },
          {
            category: "Registrasi Buku Tamu",
            description:
              "Mencatat identitas, asal instansi/warga, keperluan, dan waktu kunjungan pada buku tamu/sistem antrean secara tertib.",
          },
          {
            category: "Verifikasi Awal Berkas",
            description:
              "Membantu pengecekan kelengkapan dokumen permohonan warga sesuai checklist loket sebelum diserahkan ke petugas.",
          },
          {
            category: "Checklist Kegiatan/Rapat",
            description:
              "Menyiapkan daftar hadir, tata letak ruangan, papan nama, mikrofon/proyektor, dan bahan rapat/sosialisasi dinas.",
          },
          {
            category: "Dukungan Protokol",
            description:
              "Membantu penerimaan tamu undangan, pengaturan tempat duduk, dan kelancaran susunan acara sesuai arahan panitia.",
          },
          {
            category: "Dokumentasi & Humas",
            description:
              "Mengambil dokumentasi foto/catatan kegiatan dinas secara rapi untuk bahan laporan atau publikasi humas instansi.",
          },
          {
            category: "Input & Rekap Data",
            description:
              "Menginput dan merekap data layanan/penduduk/kegiatan ke dalam spreadsheet dengan rumus dasar bebas duplikasi.",
          },
          {
            category: "Dukungan Perlengkapan",
            description:
              "Membantu pengelolaan logistik ATK, penggandaan dokumen, serta perawatan kerapian fasilitas ruang pelayanan.",
          },
          {
            category: "Etika & Disiplin ASN/Instansi",
            description:
              "Mematuhi jam kerja, apel/tata tertib kantor, bebas pungutan liar, serta menjaga nama baik sekolah dan instansi.",
          },
          {
            category: "Standar Pelayanan Prima Publik",
            description:
              "Menerapkan sikap ramah, empati, dan kejelasan penjelasan syarat/alur layanan kepada masyarakat pada loket informasi/PTSP.",
          },
          {
            category: "Kerapian Dokumentasi & Log Harian",
            description:
              "Merekap jumlah layanan/kegiatan keprotokolan serta mengarsipkan notula dan foto dokumentasi humas secara terstruktur.",
          },
        ],
      },
      ...buildMpTeacherObjectives("MP_PEM"),
    ],
  },

  MP_BACKOFFICE_2026: {
    id: "MP_BACKOFFICE_2026",
    category: "MP",
    shortTitle: "Perkantoran — Back Office / Jasa",
    dudiSector: "Back Office Bank/RS/Hotel, Notaris, Konsultan & Logistik",
    pageRef: "Hal. 1–3, 5, 8, 10, 23–24",
    label:
      "Manajemen Perkantoran: Back Office & Jasa Profesional — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: MP_PROGRAM,
    concentration: MP_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) diturunkan dari Bidang 1 (Customer/Client Service, Hal. 3), Bidang 3 (Verifikasi & Arsip Berkas, Hal. 5), Bidang 6 (Procurement & Inventory, Hal. 8), dan Bidang 8 (Finance & Petty Cash, Hal. 10), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 23–24).",
    objectives: [
      {
        code: "MP_BO_TP1",
        title:
          "Melaksanakan administrasi berkas klien/pasien/tamu, verifikasi dokumen, pengetikan data (data entry), serta pengarsipan fisik & digital yang tertib dan rahasia.",
        description:
          "Adaptasi resmi Bidang 1 (Layanan Klien, Hal. 3) & Bidang 3 (Document Controller, Hal. 5) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 5",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan ketelitian data entry, pengecekan silang identitas berkas klien, dan penataan arsip map/digital sesuai kode unit.",
        indicators: [
          {
            category: "Etika Layanan Klien",
            description:
              "Menyapa dan melayani klien/tamu/mitra (langsung, telepon, atau pesan resmi) secara ramah, sopan, dan komunikatif.",
          },
          {
            category: "Verifikasi Kelengkapan Berkas",
            description:
              "Memeriksa kelengkapan dokumen administrasi klien (identitas, formulir, lampiran perjanjian/akta/klaim) sesuai checklist.",
          },
          {
            category: "Pengetikan & Draf Dokumen",
            description:
              "Mengetik ulang atau melengkapi templat surat/formulir/berita acara dengan cepat, rapi, dan bebas salah eja.",
          },
          {
            category: "Ketepatan Data Entry",
            description:
              "Menginput data identitas, nomor transaksi, atau jadwal ke sistem informasi/spreadsheet secara akurat.",
          },
          {
            category: "Pengecekan Silang",
            description:
              "Melakukan proofreading dan pencocokan ulang (cross-check) antara dokumen fisik dan hasil input sebelum disimpan.",
          },
          {
            category: "Register Berkas",
            description:
              "Mencatat penerimaan, progres pengerjaan, dan serah terima dokumen klien pada buku/sheet kontrol.",
          },
          {
            category: "Digitalisasi Dokumen",
            description:
              "Memindai berkas pendukung ke format PDF/gambar jelas dan menyimpannya ke folder sesuai kode klien/tanggal.",
          },
          {
            category: "Pengarsipan Fisik",
            description:
              "Menyusun map berkas pada rak/filling cabinet secara urut dan mudah ditemukan kembali saat dibutuhkan.",
          },
          {
            category: "Tanda Terima Dokumen",
            description:
              "Membuat bukti tanda terima/penyerahan dokumen asli lengkap dengan nama, tanggal, dan tanda tangan penerima.",
          },
          {
            category: "Kerahasiaan Data Pribadi",
            description:
              "Menjaga kerahasiaan penuh atas data pribadi/medis/hukum/keuangan klien sesuai ketentuan privasi dan NDA kantor.",
          },
          {
            category: "Verifikasi Ulang Data Entry",
            description:
              "Melakukan pemeriksaan silang (cross-check) terhadap ejaan nama, NIK/NPWP, nomor berkas, dan nominal sebelum menyimpan data klien.",
          },
          {
            category: "Ketertiban Indeks Digital & Fisik",
            description:
              "Menamai folder digital dan menempel label map fisik klien secara konsisten sesuai sistem pengindeksan unit back office.",
          },
        ],
      },
      {
        code: "MP_BO_TP2",
        title:
          "Melaksanakan dukungan administrasi pengadaan (procurement), pencatatan inventaris/logistik kantor, serta pengelolaan bukti kas kecil (petty cash) operasional.",
        description:
          "Adaptasi resmi Bidang 6 (Procurement & Inventory, Hal. 8) & Bidang 8 (Finance & Petty Cash Admin, Hal. 10) Panduan PKL Manajemen Perkantoran 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 8, 10",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan ulang verifikasi formulir Purchase Requisition (PR), kartu stok logistik, dan pencatatan bukti pengeluaran kas kecil secara rapi.",
        indicators: [
          {
            category: "Verifikasi PR",
            description:
              "Menerima dan memeriksa kelengkapan formulir permintaan pembelian (Purchase Requisition) dari unit kerja.",
          },
          {
            category: "Perbandingan Penawaran",
            description:
              "Membantu mengumpulkan dan merekap tabel perbandingan harga (quotation) dari beberapa vendor secara objektif.",
          },
          {
            category: "Draf Purchase Order",
            description:
              "Membantu menyiapkan draf pesanan pembelian (PO) sesuai spesifikasi barang, kuantitas, dan harga yang disetujui.",
          },
          {
            category: "Penerimaan Barang",
            description:
              "Mencocokkan fisik barang datang dengan surat jalan/faktur dan PO serta mencatat berita acara terima barang.",
          },
          {
            category: "Kartu Stok & Inventaris",
            description:
              "Mencatat barang masuk-keluar serta memperbarui daftar inventaris perlengkapan kantor secara berkala.",
          },
          {
            category: "Verifikasi Bukti Kas Kecil",
            description:
              "Memeriksa kelengkapan dan keabsahan struk, nota, kuitansi, atau bukti reimbursement pengeluaran operasional.",
          },
          {
            category: "Pencatatan Petty Cash",
            description:
              "Mencatat transaksi kas kecil harian ke dalam spreadsheet/buku kas beserta pos pengeluaran dan saldo akhir.",
          },
          {
            category: "Rekap Tagihan Operasional",
            description:
              "Membantu menyusun jadwal pengingat dan rekap tagihan rutin kantor (listrik, internet, kurir, sewa, vendor).",
          },
          {
            category: "Pengarsipan Bukti Transaksi",
            description:
              "Menempelkan/membundel nota kecil, salinan PO, surat jalan, dan faktur secara kronologis dan rapi.",
          },
          {
            category: "Disiplin, 5R & K3LH",
            description:
              "Bekerja jujur, tepat waktu, kolaboratif antarbagian, serta menjaga kerapian dan keselamatan ruang kerja.",
          },
          {
            category: "Pemeriksaan Kondisi & Stok ATK",
            description:
              "Membantu pengecekan fisik penerimaan barang logistik kantor terhadap Purchase Order serta mencatat mutasi keluar-masuk ATK dengan akurat.",
          },
          {
            category: "Kelengkapan Nota & Rekap Petty Cash",
            description:
              "Memastikan setiap pengeluaran kas kecil operasional disertai kuitansi sah, tanggal, dan tanda terima yang lengkap.",
          },
        ],
      },
      ...buildMpTeacherObjectives("MP_BO"),
    ],
  },
};
