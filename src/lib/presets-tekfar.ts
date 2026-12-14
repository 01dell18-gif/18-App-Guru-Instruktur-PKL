import type { PresetLearningObjective, RubricPreset } from "./presets";

// ============================================================================
// 5. FARMASI (FAR) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: FAR - Panduan PKL (27 hal.)
// Konsentrasi resmi exact match src/lib/concentrations.ts
// ============================================================================

export const FAR_PROGRAM = "Teknologi Farmasi";
export const FAR_CONCENTRATION =
  "Layanan Penunjang Kefarmasian Klinis dan Komunitas";

function buildFarTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan (logbook dan jobsheet), kepatuhan terhadap etika kerahasiaan medis, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan logbook harian, jobsheet, monitoring berkala, laporan, dan komunikasi instruktur (Verbatim Panduan FAR 2026 Hal. 25 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 25–27",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat belum kompeten akan diberikan penguatan karakter, etika profesi, dan pembimbingan akademik intensif oleh guru pembimbing PKL bekerja sama dengan instruktur dunia kerja.",
      indicators: [
        {
          category: "Logbook & Jobsheet",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL dan lembar kerja (jobsheet) pelayanan kefarmasian secara rutin, jujur, dan lengkap dengan tetap menjaga kerahasiaan identitas pasien.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan pelaksanaan PKL dan berkonsultasi kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Inisiatif & Pustaka Ilmiah",
          description:
            "Menunjukkan inisiatif mencari solusi ilmiah melalui pustaka resmi (ISO, MIMS, Farmakope, Pionas) atas kendala teknis kefarmasian sebelum meminta bantuan.",
        },
        {
          category: "Disiplin & Etika Profesi",
          description:
            "Mematuhi seluruh tata tertib tempat PKL (jam kerja/shift, kelengkapan APD/seragam, etika profesi kefarmasian, K3LH) dan menjaga nama baik sekolah serta mitra dunia kerja.",
        },
        {
          category: "Ketepatan Penugasan",
          description:
            "Menyelesaikan lembar kerja, tugas monitoring, serta pelaporan PKL tepat waktu tanpa menunda jadwal bimbingan.",
        },
        {
          category: "Respon Pembimbingan",
          description:
            "Menerima koreksi terkait penyiapan sediaan, pelabelan etiket, atau komunikasi pasien secara terbuka lalu menindaklanjutinya dengan cermat.",
        },
        {
          category: "Validasi Logbook & Kerahasiaan",
          description:
            "Memperoleh validasi berkala atas jurnal kegiatan PKL dan tetap menaati etika kerahasiaan rekam medis serta resep pasien.",
        },
        {
          category: "Laporan PKL",
          description:
            "Menyelesaikan laporan PKL serta menggunakan data pengamatan non-rahasia, pengalaman kerja, dan kajian pustaka selama PKL sebagai bahan laporan dan presentasi yang sistematis.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis fasilitas pelayanan kefarmasian dan proses kerja pada masing-masing bidang kerjanya di tempat PKL serta peluang wirausaha produk kesehatan komunitas melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat ujian presentasi observasi alur pelayanan farmasi, wirausaha kesehatan komunitas, dan refleksi akhir (Diperluas 8 indikator dari Panduan FAR 2026 Hal. 25–27).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 26–27",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan laporan/presentasi alur bisnis fasilitas pelayanan kefarmasian serta analisis peluang wirausaha kesehatan komunitas dan mengulang presentasi.",
      indicators: [
        {
          category: "Alur Pelayanan Farmasi",
          description:
            "Menjelaskan alur pelayanan dan proses bisnis di fasilitas pelayanan kefarmasian (Apotek/IFRS/Puskesmas/Klinik/PBF) mulai dari pengadaan, penyimpanan (FEFO & Cold Chain), pelayanan resep/swamedikasi, hingga pelaporan dan pemusnahan obat.",
        },
        {
          category: "Struktur Organisasi & Peran",
          description:
            "Menguraikan struktur organisasi fasilitas kesehatan/apotek, pembagian kewenangan Apoteker dan Tenaga Vokasi Farmasi (TTK), serta koordinasi tim.",
        },
        {
          category: "Regulasi & K3LH Farmasi",
          description:
            "Menjelaskan kepatuhan terhadap regulasi kefarmasian (CDOB/PMK pelayanan kefarmasian), pengelolaan limbah medis, dan keselamatan kerja.",
        },
        {
          category: "SIM Farmasi & Teknologi",
          description:
            "Menjelaskan penggunaan sistem informasi manajemen apotek/farmasi (SIMRS/SIM-Apotek), kartu stok digital, dan pelaporan SIPNAP.",
        },
        {
          category: "Kewirausahaan Kesehatan",
          description:
            "Mengidentifikasi peluang wirausaha di bidang penunjang kesehatan dan kefarmasian komunitas (seperti produk minuman herbal/simplisia terstandar, toko alkes rumah tangga, atau edukator kesehatan) dengan alasan logis dan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun naskah laporan observasi dan bahan paparan presentasi secara ilmiah, terstruktur, dan bebas data identitas pasien.",
        },
        {
          category: "Komunikasi Presentasi",
          description:
            "Menyampaikan presentasi dengan bahasa yang santun, tepat secara terminologi farmasi, dan mampu menjawab pertanyaan guru pembimbing.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran, peningkatan kompetensi teknis (hard skills), dan kematangan karakter (soft skills) selama PKL sebagai bentuk refleksi pembelajaran menyeluruh.",
        },
      ],
    },
  ];
}

// ============================================================================
// 6. TEKNIK KOMPUTER & JARINGAN (TKJ) — 3 Bidang DUDI × 4 TP (70:30)
// Sumber: TKJ - Panduan Perencanaan PKL (26 hal.)
// ============================================================================

export const TKJ_PROGRAM = "Teknik Jaringan Komputer dan Telekomunikasi";
export const TKJ_CONCENTRATION = "Teknik Komputer dan Jaringan";

function buildTkjTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan pemeriksaan logbook harian, jobsheet, monitoring berkala, laporan, dan komunikasi instruktur (Verbatim Panduan TKJ 2026 Hal. 24 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–25",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat Belum Kompeten akan diberikan penguatan karakter kerja, pembimbingan teknis penyusunan laporan/dokumentasi, serta pendampingan intensif oleh guru pembimbing PKL berkoordinasi dengan instruktur dunia kerja.",
      indicators: [
        {
          category: "Logbook & Jobsheet",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL (mencatat jenis pekerjaan jaringan, lokasi/WO, perangkat yang ditangani, dan hasil kerja) secara rutin, jujur, dan lengkap.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan pelaksanaan PKL dan berkonsultasi kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Inisiatif Troubleshooting",
          description:
            "Menunjukkan inisiatif menganalisis dan mencari referensi solusi atas kendala teknis jaringan/troubleshooting (melalui dokumentasi teknis/manual perangkat) sebelum meminta bantuan.",
        },
        {
          category: "Disiplin, K3LH & NDA",
          description:
            "Mematuhi seluruh tata tertib tempat PKL (jam kerja/shift, penggunaan APD/K3LH, etika komunikasi dengan klien, serta NDA) dan menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Tenggat & SLA",
          description:
            "Menyelesaikan penugasan instalasi/troubleshoot jaringan, pembaruan topologi, serta pelaporan PKL tepat waktu sesuai target kerja.",
        },
        {
          category: "Respon Umpan Balik",
          description:
            "Menerima koreksi teknis konfigurasi atau terminasi kabel dari instruktur DUDI secara profesional dan segera melaksanakan pengujian ulang.",
        },
        {
          category: "Validasi Logbook Teknis",
          description:
            "Melampirkan dokumentasi foto topologi/pengujian redaman yang diizinkan NDA dan mendapatkan validasi rutin instruktur pada logbook.",
        },
        {
          category: "Laporan Teknis PKL",
          description:
            "Menyelesaikan laporan PKL dengan menggunakan data teknis nyata, topologi, hasil pengukuran, dan pengalaman kerja selama PKL sebagai bahan laporan atau presentasi yang dapat dipertanggungjawabkan (tanpa melanggar NDA klien).",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis perusahaan ISP/System Integrator dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi alur bisnis jaringan, technopreneurship TKJ, dan refleksi akhir (Diperluas 8 indikator dari Panduan TKJ 2026 Hal. 24–25).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–25",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan laporan/paparan alur bisnis operasional jaringan serta rancangan peluang technopreneurship TKJ dan mengulang presentasi.",
      indicators: [
        {
          category: "Alur Bisnis Jaringan",
          description:
            "Menjelaskan alur proses bisnis dan operasional teknis pada divisi jaringan di tempat PKL (mulai dari survei lokasi/penerbitan Work Order, staging perangkat, instalasi & splicing, aktivasi/integrasi NOC, hingga pemeliharaan & penanganan gangguan/SLA).",
        },
        {
          category: "Struktur Tim & Koordinasi",
          description:
            "Menguraikan peran NOC, Helpdesk, Teknisi Lapangan/Provisioning, dan System Engineer serta mekanisme eskalasi tiket gangguan.",
        },
        {
          category: "Standar K3LH & Keamanan Jaringan",
          description:
            "Menjelaskan penerapan SOP keselamatan kerja ketinggian/kelistrikan, standar pengkabelan/redaman optik, dan kebijakan keamanan akses jaringan.",
        },
        {
          category: "Perangkat & Tools Jaringan",
          description:
            "Menjelaskan fungsi alat ukur & perangkat utama (OTDR, OPM, Fusion Splicer, MikroTik/Cisco/OLT, NMS monitoring) yang digunakan di DUDI.",
        },
        {
          category: "Technopreneurship TKJ",
          description:
            "Mengidentifikasi peluang wirausaha (technopreneurship) di bidang Teknik Komputer dan Jaringan (seperti kemitraan resmi layanan internet/RT-RW Net legal, jasa instalasi LAN/Wi-Fi/IP CCTV, atau freelance network consultant) beserta analisis kebutuhan modal dan teknisnya secara logis serta komunikatif.",
        },
        {
          category: "Sistematika Laporan Teknis",
          description:
            "Menyusun laporan teknis PKL dilengkapi diagram topologi/alur kerja yang terbaca jelas, akurat, dan menjaga keamanan kredensial/IP internal mitra.",
        },
        {
          category: "Presentasi & Tanya Jawab",
          description:
            "Mempresentasikan laporan dengan terminologi jaringan yang benar, percaya diri, dan mampu menjawab pertanyaan troubleshooting guru pembimbing.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran, peningkatan kompetensi teknis (hard skills) maupun karakter kerja (soft skills) selama PKL sebagai bentuk refleksi kesiapan memasuki dunia kerja.",
        },
      ],
    },
  ];
}

// ============================================================================
// 7. TEKNIK SEPEDA MOTOR (TSM) — 3 Bidang DUDI × 4 TP (2 DUDI + 2 Guru · 70:30)
// Sumber: TSM - Panduan Perencanaan PKL (26 hal.)
// ============================================================================

export const TSM_PROGRAM = "Teknik Otomotif";
export const TSM_CONCENTRATION = "Teknik Sepeda Motor";

function buildTsmTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan (logbook dan jobsheet), serta pelaporan perkembangan secara berkala kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL berdasarkan pemeriksaan jurnal/logbook harian, jobsheet servis, monitoring berkala, laporan, dan komunikasi instruktur bengkel (Verbatim Panduan TSM 2026 Hal. 24 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–26",
      isVerbatim: false,
      defaultFollowUp:
        "Murid yang mendapat predikat Belum Kompeten akan diberikan penguatan karakter kedisiplinan, pendampingan penyusunan dokumentasi teknis, serta pembimbingan intensif oleh guru pembimbing PKL berkoordinasi dengan pihak bengkel mitra.",
      indicators: [
        {
          category: "Logbook & Jobsheet",
          description:
            "Mengisi jurnal / logbook kegiatan harian PKL serta lembar kerja (jobsheet) servis secara rutin, jujur, rapi, dan lengkap dengan verifikasi instruktur bengkel.",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan kegiatan, capaian pekerjaan, dan kendala di tempat PKL kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Inisiatif & Literasi BPR",
          description:
            "Menunjukkan inisiatif membaca Buku Pedoman Reparasi (BPR) dan berdiskusi dengan mekanik senior untuk mencari solusi atas kendala teknis sebelum meminta bantuan penuh.",
        },
        {
          category: "Disiplin, APD & 5R",
          description:
            "Mematuhi seluruh tata tertib bengkel tempat PKL (jam kehadiran, penggunaan APD/wearpack, K3LH, budaya 5R, sopan santun) dan menjaga nama baik sekolah.",
        },
        {
          category: "Ketepatan Waktu Servis",
          description:
            "Menyelesaikan pekerjaan pemeliharaan berkala, pencatatan hasil ukur, serta laporan sekolah tepat waktu sesuai estimasi pit bengkel.",
        },
        {
          category: "Respon Evaluasi Mekanik",
          description:
            "Menerima koreksi penggunaan kunci momen, SST, atau urutan diagnosa dari Kepala Mekanik secara kooperatif lalu menindaklanjutinya dengan tepat.",
        },
        {
          category: "Validasi Jurnal & Bukti Kerja",
          description:
            "Memastikan jurnal kegiatan harian terverifikasi secara berkala oleh instruktur bengkel disertai catatan unit/jenis servis yang ditangani.",
        },
        {
          category: "Laporan Teknis PKL",
          description:
            "Menyelesaikan laporan PKL dengan menggunakan data teknis nyata, dokumentasi pengerjaan, dan hasil pengamatan selama di bengkel sebagai bahan laporan dan presentasi.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis bengkel resmi sepeda motor, budaya kerja industri, peluang wirausaha otomotif, dan proses kerja pada masing-masing bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi alur bisnis bengkel, peluang wirausaha otomotif, dan refleksi akhir (Diperluas 8 indikator dari Panduan TSM 2026 Hal. 24–26).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 24–26",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan paparan alur bisnis bengkel sepeda motor serta gagasan wirausaha otomotif dan mengulang presentasi bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Bisnis Bengkel",
          description:
            "Menjelaskan secara runtut alur bisnis bengkel sepeda motor dan proses kerja departemen servis mulai dari penerimaan di Service Advisor (PKB), pengerjaan di pit mekanik, pengambilan suku cadang di Partman, hingga Final Inspection dan penyerahan unit.",
        },
        {
          category: "Struktur Organisasi Bengkel",
          description:
            "Memetakan struktur organisasi bengkel (Kepala Bengkel, SA, Kepala Mekanik, Mekanik, Partman, Kasir) beserta koordinasi antarbagian.",
        },
        {
          category: "Budaya Kerja 5R & K3LH",
          description:
            "Menjelaskan penerapan SOP keselamatan kerja bengkel, penanganan limbah B3 (oli bekas/aki), serta disiplin 5R pada area servis.",
        },
        {
          category: "Peralatan Diagnostik Modern",
          description:
            "Menguraikan fungsi Special Service Tools (SST), alat ukur presisi, dan diagnostic scanner sistem injeksi/EV yang digunakan di bengkel mitra.",
        },
        {
          category: "Wirausaha Otomotif",
          description:
            "Mengidentifikasi peluang wirausaha di bidang Teknik Sepeda Motor (misal: bengkel servis berkala mandiri, home service injeksi, atau toko suku cadang/oli) dengan alasan logis dan mempresentasikan ide usaha tersebut dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan Teknis",
          description:
            "Menyusun laporan PKL dan paparan studi kasus perbaikan komponen secara runtut, akurat menurut data BPR, dan rapi.",
        },
        {
          category: "Komunikasi & Tanya Jawab",
          description:
            "Mempresentasikan hasil observasi dengan bahasa teknis otomotif yang tepat, percaya diri, dan mampu menjawab pertanyaan evaluasi.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran teknis, budaya kerja industri, dan pengalaman selama PKL secara komprehensif sebagai bentuk refleksi kesiapan memasuki dunia kerja.",
        },
      ],
    },
  ];
}

export type TekfarPresetId =
  | "FAR_APOTEK_2026"
  | "FAR_IFRS_2026"
  | "FAR_PUSKESMAS_PBF_2026"
  | "TKJ_ISP_2026"
  | "TKJ_INTEGRATOR_2026"
  | "TKJ_IT_SUPPORT_2026"
  | "TSM_BENGKEL_RESMI_2026"
  | "TSM_BENGKEL_UMUM_2026"
  | "TSM_EV_PERAKITAN_2026";

export const TEKFAR_PRESETS: Record<TekfarPresetId, RubricPreset> = {
  // --------------------------------------------------------------------------
  // FARMASI (3 Bidang DUDI — dari FAR - Panduan PKL.pdf)
  // --------------------------------------------------------------------------
  FAR_APOTEK_2026: {
    id: "FAR_APOTEK_2026",
    category: "FARMASI",
    shortTitle: "Farmasi — Apotek Ritel / Mandiri",
    dudiSector: "Apotek Mandiri, Apotek Jaringan Ritel & Toko Obat Berizin",
    pageRef: "Hal. 1–9, 25–27",
    label:
      "Farmasi: Apotek Ritel / Mandiri — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: FAR_PROGRAM,
    concentration: FAR_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 1–3 (Skrining, Peracikan Non-Steril & Dispensing, Hal. 3–5) serta Bidang 4, 6 & 7 (Swamedikasi, Stok & Arsip, Hal. 6, 8–9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27).",
    objectives: [
      {
        code: "FAR_APT_TP1",
        title:
          "Melaksanakan skrining administratif resep, perhitungan & peracikan sediaan non-steril, penyiapan obat jadi, serta penulisan etiket dengan prinsip double check di bawah supervisi Apoteker/TVF.",
        description:
          "Adaptasi resmi Bidang 1 (Skrining Resep, Hal. 3), Bidang 2 (Peracikan Non-Steril, Hal. 4), & Bidang 3 (Dispensing & Labeling, Hal. 5) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–5",
        isVerbatim: false,
        defaultFollowUp:
          "Belum diperkenankan menangani resep pasien secara mandiri; wajib mengulang latihan simulasi perhitungan dan peracikan menggunakan bahan plasebo hingga memenuhi standar ketelitian dan mutu apotek.",
        indicators: [
          {
            category: "APD & Higiene",
            description:
              "Menerapkan cuci tangan higienis serta mengenakan jas/seragam kerja, masker, dan sarung tangan bersih sebelum meracik.",
          },
          {
            category: "Skrining Administratif",
            description:
              "Memeriksa kelengkapan administratif resep (data dokter, tanggal, nama/umur pasien, signa, dan paraf) serta melaporkan kejanggalan.",
          },
          {
            category: "Perhitungan Bahan",
            description:
              "Menghitung dosis dan jumlah tablet/bahan baku yang dibutuhkan secara tepat lalu meminta verifikasi Apoteker/TVF.",
          },
          {
            category: "Pengambilan Obat & FEFO",
            description:
              "Mengambil sediaan sesuai resep (bentuk, kekuatan dosis, nama generik/dagang) dengan memeriksa kedaluwarsa (FEFO) dan kewaspadaan LASA.",
          },
          {
            category: "Kebersihan Alat Racik",
            description:
              "Menyiapkan dan membersihkan mortir, stamper, sudip, timbangan, dan meja racik sebelum dan sesudah digunakan.",
          },
          {
            category: "Teknik Peracikan",
            description:
              "Meracik sediaan non-steril (pulveres, kapsul, salep/krim, atau rekonstitusi sirup kering) secara homogen, rapi, dan higienis.",
          },
          {
            category: "Pengemasan Sediaan",
            description:
              "Mengemas obat jadi maupun racikan ke dalam wadah/klip plastik/pot yang rapat, bersih, dan sesuai jenis sediaan.",
          },
          {
            category: "Etiket & Label Tambahan",
            description:
              "Menulis etiket putih/biru secara jelas dan lengkap (nama pasien, tanggal, aturan pakai) plus label kocok dahulu/habiskan bila perlu.",
          },
          {
            category: "Pemeriksaan Ganda",
            description:
              "Melakukan double check kesesuaian obat, jumlah, dan etiket terhadap resep asli sebelum diserahkan ke Apoteker/TVF.",
          },
          {
            category: "K3LH & Kerapian Area",
            description:
              "Mengembalikan stok obat ke rak semula, membuang sampah kemasan pada tempatnya, dan menjaga kerahasiaan data pasien.",
          },
          {
            category: "Verifikasi Etiket & Dosis Aman",
            description:
              "Melakukan pemeriksaan akhir kesesuaian nama pasien, aturan pakai, tanggal kedaluwarsa, serta tanda peringatan khusus bersama pembimbing teknis.",
          },
          {
            category: "Kebersihan Alat Racik & K3LH",
            description:
              "Membersihkan mortir, stamper, dan timbangan setelah peracikan serta mematuhi protokol APD dasar (jas praktik/masker) di ruang racik.",
          },
        ],
      },
      {
        code: "FAR_APT_TP2",
        title:
          "Melaksanakan dukungan pelayanan swamedikasi (OTC/OGB/herbal), pencatatan defekta, penataan stok rak (FEFO/FIFO & suhu), serta pengarsipan dokumen apotek.",
        description:
          "Adaptasi resmi Bidang 4 (Swamedikasi & KIE Dasar, Hal. 6), Bidang 5–6 (Pengadaan & Stok, Hal. 7–8), & Bidang 7 (Admin Farmasi, Hal. 9) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6–9",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan simulasi penggalian keluhan swamedikasi (WWHAM), pencatatan kartu stok dan buku defekta, serta pemilahan arsip resep di bawah supervisi Apoteker.",
        indicators: [
          {
            category: "Etika Layanan Pasien",
            description:
              "Menyambut pasien dengan ramah, empatik, sopan, dan komunikatif sesuai standar pelayanan kefarmasian.",
          },
          {
            category: "Penggalian Info Swamedikasi",
            description:
              "Membantu menggali keluhan ringan, siapa yang sakit, lama gejala, serta riwayat alergi/obat pasien sebelum merekomendasikan.",
          },
          {
            category: "Batasan Kewenangan",
            description:
              "Hanya membantu layanan obat bebas/bebas terbatas/herbal di bawah supervisi dan merujuk obat keras atau gejala berat ke Apoteker.",
          },
          {
            category: "KIE Dasar & Etiket",
            description:
              "Menyampaikan aturan pakai, waktu minum, cara penyimpanan dasar, serta memastikan pasien memahami instruksi (di bawah supervisi).",
          },
          {
            category: "Buku Defekta & Penerimaan",
            description:
              "Mencatat obat yang mencapai stok minimum pada buku defekta serta membantu pengecekan fisik barang datang terhadap faktur/SP.",
          },
          {
            category: "Penataan Rak & Golongan",
            description:
              "Menata obat secara alfabetis/farmakologis/bentuk sediaan sesuai golongan serta prinsip FEFO/FIFO.",
          },
          {
            category: "Pemantauan Suhu & ED",
            description:
              "Mencatat suhu ruangan dan lemari pendingin (cold chain) harian serta mendata obat mendekati kedaluwarsa (near ED).",
          },
          {
            category: "Kartu Stok & Opname",
            description:
              "Mencatat mutasi masuk-keluar obat pada kartu stok fisik/digital secara akurat dan membantu stock opname berkala.",
          },
          {
            category: "Pengarsipan Resep & Faktur",
            description:
              "Memilah dan mengarsipkan resep harian (umum, BPJS, OOT/prekursor/narkotika-psikotropika) serta faktur secara kronologis.",
          },
          {
            category: "Integritas & Kerahasiaan",
            description:
              "Menjaga kerapian konter, ketelitian input transaksi apotek, dan kerahasiaan riwayat pengobatan pasien.",
          },
          {
            category: "Pemantauan Suhu & Kedaluwarsa",
            description:
              "Membantu pencatatan log suhu ruangan/lemari pendingin secara rutin dan menandai obat mendekati kedaluwarsa sesuai kaidah FEFO.",
          },
          {
            category: "Etika Batas Kewenangan",
            description:
              "Merujuk pertanyaan klinis lanjutan atau penyerahan obat keras kepada Apoteker/TTK penanggung jawab sesuai batas kewenangan PKL.",
          },
        ],
      },
      ...buildFarTeacherObjectives("FAR_APT"),
    ],
  },

  FAR_IFRS_2026: {
    id: "FAR_IFRS_2026",
    category: "FARMASI",
    shortTitle: "Farmasi — Instalasi RS (IFRS)",
    dudiSector: "Instalasi Farmasi Rumah Sakit (Depo Rawat Jalan/Inap & Gudang)",
    pageRef: "Hal. 1–5, 7–9, 25–27",
    label:
      "Farmasi: Instalasi Farmasi RS (IFRS) — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: FAR_PROGRAM,
    concentration: FAR_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) disesuaikan untuk depo & gudang IFRS dari Bidang 1–3 (E-Resep, Peracikan & Dispensing UDD/ODD, Hal. 3–5) serta Bidang 5–7 (Logistik, BMHP, Cold Chain & Pelaporan, Hal. 7–9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27).",
    objectives: [
      {
        code: "FAR_RS_TP1",
        title:
          "Melaksanakan asistensi pelayanan e-resep rawat jalan/inap, penyiapan obat sistem UDD/ODD, peracikan non-steril, dan pelabelan aman (LASA/High Alert) di depo IFRS.",
        description:
          "Adaptasi resmi Bidang 1 (Skrining, Hal. 3), Bidang 2 (Peracikan Non-Steril, Hal. 4), & Bidang 3 (Dispensing & Labeling, Hal. 5) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–5",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan ketat pada keselamatan pasien (patient safety), pemisahan obat LASA/High Alert, serta latihan penyiapan etiket sistem UDD/ODD dengan supervisi penuh.",
        indicators: [
          {
            category: "PPI & APD Rumah Sakit",
            description:
              "Menerapkan 5 momen cuci tangan (PPI), mengenakan APD/seragam rapi, serta mematuhi protokol keselamatan kerja rumah sakit.",
          },
          {
            category: "Verifikasi E-Resep",
            description:
              "Memeriksa kelengkapan data resep/e-resep (nama pasien, no. RM, tanggal lahir, poliklinik/ruangan, dokter, dan aturan pakai).",
          },
          {
            category: "Kewaspadaan LASA/High Alert",
            description:
              "Mengenali penandaan Tall Man Lettering, stiker LASA, dan lemari/rak khusus obat High Alert tanpa mengambil sembarangan.",
          },
          {
            category: "Penyiapan Sediaan Jadi",
            description:
              "Mengambil sediaan obat jadi (tablet, kapsul, sirup, tetes, inhaler, supositoria, atau insulin) sesuai jenis, dosis, dan jumlah resep.",
          },
          {
            category: "Asistensi Sistem UDD/ODD",
            description:
              "Membantu penyiapan dan pemilahan dosis obat rawat inap (Unit Dose / Once Daily Dispensing) berdasarkan waktu pemberian (pagi/siang/sore/malam).",
          },
          {
            category: "Peracikan Non-Steril",
            description:
              "Menghitung dan meracik sediaan non-steril (puyer/kapsul/salep) secara higienis dan homogen setelah diverifikasi TVF/Apoteker.",
          },
          {
            category: "Cetak & Tempel Etiket",
            description:
              "Mencetak/menulis etiket lengkap identitas ganda pasien (nama + no. RM/tanggal lahir) dan menempelkannya tanpa menutupi info ED/batch.",
          },
          {
            category: "Double Check 5 Benar",
            description:
              "Melakukan pemeriksaan ulang berjenjang (benar pasien, obat, dosis, rute, waktu) bersama pembimbing sebelum distribusi/penyerahan.",
          },
          {
            category: "Etika Komunikasi Klinis",
            description:
              "Berkomunikasi santun dan ringkas dengan perawat ruangan, pasien, keluarga, serta sesama staf farmasi.",
          },
          {
            category: "Kerahasiaan Rekam Medis",
            description:
              "Menjaga kerahasiaan identitas, diagnosis, dan terapi pasien serta tidak mendokumentasikan data medis dengan ponsel pribadi.",
          },
          {
            category: "Double Check LASA / High Alert",
            description:
              "Melakukan pengecekan ganda kesesuaian nama, kekuatan sediaan, dan stiker penanda pada obat LASA/High Alert bersama tenaga teknis IFRS.",
          },
          {
            category: "Kepatuhan PPI & Kebersihan Depo",
            description:
              "Menerapkan prinsip Pencegahan dan Pengendalian Infeksi (cuci tangan 6 langkah, APD) serta merapikan keranjang UDD/ODD sesuai alur depo.",
          },
        ],
      },
      {
        code: "FAR_RS_TP2",
        title:
          "Melaksanakan penerimaan, penyimpanan, pengendalian stok perbekalan farmasi & BMHP (FEFO, Cold Chain), serta administrasi distribusi/pelaporan depo & gudang IFRS.",
        description:
          "Adaptasi resmi Bidang 5 (Pengadaan & Penerimaan, Hal. 7), Bidang 6 (Penyimpanan & Gudang, Hal. 8), & Bidang 7 (Admin & Pemusnahan, Hal. 9) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 7–9",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang praktik pencocokan nomor batch/ED pada faktur penerimaan, pencatatan log suhu cold chain, dan prosedur stock opname BMHP/obat gudang.",
        indicators: [
          {
            category: "Penerimaan Gudang",
            description:
              "Membantu pemeriksaan fisik obat dan BMHP datang terhadap faktur/SP (nama, jumlah, nomor batch, tanggal ED, kondisi segel).",
          },
          {
            category: "Penataan Gudang & Depo",
            description:
              "Menata obat, cairan infus, dan BMHP di atas palet/rak sesuai bentuk sediaan, kelas terapi, alfabetis, dan prinsip FEFO/FIFO.",
          },
          {
            category: "Monitoring Cold Chain",
            description:
              "Memeriksa dan mencatat suhu serta kelembapan ruang penyimpanan dan lemari es rantai dingin (2–8 °C) secara rutin.",
          },
          {
            category: "Distribusi/Amprahan Depo",
            description:
              "Membantu penyiapan permintaan perbekalan (amprahan) dari depo/unit pelayanan sesuai formulir yang telah disetujui.",
          },
          {
            category: "Kartu Stok & SIMRS",
            description:
              "Mencatat mutasi masuk-keluar pada kartu stok atau membantu pencatatan inventori sesuai hak akses yang diberikan.",
          },
          {
            category: "Stock Opname & Near ED",
            description:
              "Membantu pelaksanaan stock opname serta memisahkan dan melaporkan stok mendekati kedaluwarsa (near ED) atau rusak.",
          },
          {
            category: "Identifikasi Limbah Farmasi",
            description:
              "Memilah limbah medis/farmasi, kemasan tajam, dan obat rusak/kedaluwarsa ke area karantina/wadah sesuai SOP K3RS.",
          },
          {
            category: "Arsip Resep & Dokumen",
            description:
              "Mengelompokkan dan mengarsipkan lembar resep (BPJS/umum/narkotika-psikotropika), faktur, serta bukti distribusi ruangan.",
          },
          {
            category: "Dukungan Rekap SIPNAP",
            description:
              "Membantu penyusunan data rekap harian penggunaan sediaan terkendali di bawah pengawasan ketat Apoteker penanggung jawab.",
          },
          {
            category: "K3RS & Budaya Kerja 5R",
            description:
              "Menerapkan teknik angkat beban aman di gudang, menjaga jalur evakuasi bebas hambatan, serta menjaga kerapian area kerja.",
          },
          {
            category: "Pencatatan Kartu Stok & Cold Chain",
            description:
              "Memperbarui kartu stok perbekalan farmasi secara real-time saat barang masuk/keluar serta memantau stabilitas suhu rantai dingin.",
          },
          {
            category: "Verifikasi Dokumen Serah Terima",
            description:
              "Memeriksa kesesuaian nomor batch, jumlah, dan tanggal kedaluwarsa pada faktur/surat jalan dengan fisik barang sebelum ditandatangani.",
          },
        ],
      },
      ...buildFarTeacherObjectives("FAR_RS"),
    ],
  },

  FAR_PUSKESMAS_PBF_2026: {
    id: "FAR_PUSKESMAS_PBF_2026",
    category: "FARMASI",
    shortTitle: "Farmasi — Puskesmas, Klinik & PBF",
    dudiSector: "Puskesmas, Klinik Pratama/Utama, PBF (CDOB) & Herbal Komunitas",
    pageRef: "Hal. 1–3, 5–10, 25–27",
    label:
      "Farmasi: Puskesmas, Klinik & PBF — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: FAR_PROGRAM,
    concentration: FAR_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 1, 3–4 & 8 (Pelayanan Dasar/PIO/Herbal, Hal. 3, 5–6, 10) serta Bidang 5–7 (Gudang, LPLPO & Distribusi CDOB, Hal. 7–9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 25–27).",
    objectives: [
      {
        code: "FAR_PKM_TP1",
        title:
          "Melaksanakan asistensi penyiapan obat, pelabelan, KIE dasar/edukasi kesehatan komunitas, serta pengolahan awal sediaan herbal/simplisia sesuai SOP.",
        description:
          "Adaptasi resmi Bidang 1 & 3 (Pelayanan & Dispensing, Hal. 3 & 5), Bidang 4 (KIE Dasar, Hal. 6), & Bidang 8 (Herbal Komunitas, Hal. 10) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 5–6, 10",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan ulang prosedur penyiapan resep rawat jalan/komunitas, penulisan etiket jelas, dan simulasi edukasi penggunaan obat yang benar (DAGUSIBU).",
        indicators: [
          {
            category: "Higiene & APD",
            description:
              "Mengenakan seragam kerja/APD rapi dan menjaga kebersihan tangan serta meja pelayanan sesuai standar K3LH.",
          },
          {
            category: "Penerimaan Resep/Order",
            description:
              "Menerima lembar resep poli/klinik atau surat pesanan dengan ramah, memeriksa identitas dan kelengkapan administratif.",
          },
          {
            category: "Penyiapan & Pengemasan",
            description:
              "Mengambil dan mengemas sediaan obat program/umum (atau peracikan sederhana bila ada) secara tepat dosis dan jumlah.",
          },
          {
            category: "Penulisan Etiket",
            description:
              "Menulis etiket obat dengan tulisan jelas, rapi, lengkap aturan pakai (termasuk label obat luar/antibiotik habiskan).",
          },
          {
            category: "Pemeriksaan Ganda",
            description:
              "Memeriksa ulang kesesuaian nama pasien, jenis obat, kekuatan, jumlah, dan tanggal kedaluwarsa sebelum penyerahan.",
          },
          {
            category: "Edukasi DAGUSIBU / PIO",
            description:
              "Membantu penyampaian informasi dasar aturan pakai, penyimpanan, dan pembuangan obat (DAGUSIBU) di bawah supervisi.",
          },
          {
            category: "Pelayanan Ramah Komunitas",
            description:
              "Menggunakan bahasa sederhana, santun, dan mudah dipahami oleh pasien umum/lansia/masyarakat.",
          },
          {
            category: "Dokumentasi Pelayanan",
            description:
              "Mencatat buku register harian resep, jumlah item obat, atau kegiatan penyuluhan/TOGA komunitas secara tertib.",
          },
          {
            category: "Penanganan Sediaan Herbal",
            description:
              "Memahami prinsip sortasi, kebersihan, pelabelan, atau penyimpanan obat tradisional/simplisia sesuai CPOTB dasar (bila tersedia).",
          },
          {
            category: "Etika & Privasi Pasien",
            description:
              "Menjaga kerahasiaan data pasien/keluhan klinis dan mematuhi batas kewenangan supervisi tenaga farmasi.",
          },
          {
            category: "Kebersihan Area Kerja & Alat",
            description:
              "Menjaga kebersihan meja pelayanan/pengolahan simplisia dan mensterilkan peralatan kerja sesuai standar puskesmas/unit kefarmasian.",
          },
          {
            category: "Komunikasi Edukatif & Tertib Etiket",
            description:
              "Menyampaikan informasi dasar cara penyimpanan/penggunaan sediaan secara jelas serta memeriksa kelengkapan etiket di bawah supervisi.",
          },
        ],
      },
      {
        code: "FAR_PKM_TP2",
        title:
          "Melaksanakan tata kelola gudang obat/distribusi (CDOB), pencatatan stok & suhu (FEFO/FIFO), serta asistensi pelaporan LPLPO/faktur dan pengarsipan.",
        description:
          "Adaptasi resmi Bidang 5 (Pengadaan & Penerimaan, Hal. 7), Bidang 6 (Penyimpanan Gudang, Hal. 8), & Bidang 7 (Pelaporan & Pemusnahan, Hal. 9) Panduan PKL Farmasi 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 7–9",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan ulang verifikasi no. batch/ED pada dokumen penerimaan/pengiriman (SBBK/faktur), kartu stok, dan draf rekap pemakaian bulanan (LPLPO).",
        indicators: [
          {
            category: "Verifikasi Barang Datang",
            description:
              "Memeriksa kesesuaian fisik kiriman dengan SBBK/faktur/surat pesanan (jenis, jumlah, no. batch, ED, keutuhan kemasan).",
          },
          {
            category: "Penyimpanan FEFO/FIFO",
            description:
              "Menata stok obat dan BMHP pada rak/palet dengan jarak aman dari dinding/lantai menerapkan prinsip FEFO/FIFO dan standar CDOB.",
          },
          {
            category: "Pengendalian Suhu",
            description:
              "Memantau dan mencatat suhu serta kelembapan ruang gudang dan lemari pendingin vaksin/obat (cold chain) pagi & sore.",
          },
          {
            category: "Penyiapan Picking/Distribusi",
            description:
              "Menyiapkan permintaan barang untuk sub-unit (pustu/poli/IGD) atau pengiriman pesanan pelanggan (PBF) sesuai dokumen picking.",
          },
          {
            category: "Kartu Stok & Bin Card",
            description:
              "Memperbarui kartu stok/bin card setiap kali terjadi penerimaan atau pengeluaran barang lengkap dengan no. batch & ED.",
          },
          {
            category: "Stock Opname & Near ED",
            description:
              "Membantu pencocokan stok fisik dengan catatan serta menandai obat mendekati ED atau rusak ke area karantina.",
          },
          {
            category: "Rekap Pemakaian / LPLPO",
            description:
              "Membantu rekapitulasi pemakaian obat harian/bulanan sebagai bahan penyusunan LPLPO atau laporan distribusi PBF.",
          },
          {
            category: "Pengarsipan Dokumen",
            description:
              "Mengarsipkan SBBK, surat pesanan, faktur, bukti retur, dan resep secara rapi dan urut tanggal/golongan.",
          },
          {
            category: "Karantina & Pemusnahan",
            description:
              "Membantu pendataan obat rusak/kedaluwarsa pada daftar usulan pemusnahan dengan tetap mematuhi aturan keamanan.",
          },
          {
            category: "5R, K3 & Kerja Tim",
            description:
              "Menjaga gudang bebas hama/lembap/berantakan, menerapkan K3 pengangkatan barang, serta bekerja sama dengan tim unit.",
          },
          {
            category: "Ketelitian CDOB & Pengelompokan",
            description:
              "Memastikan penataan obat di palet (tidak menempel lantai/dinding), pemisahan area karantina/recall, dan rotasi FEFO berjalan tertib.",
          },
          {
            category: "Dokumentasi LPLPO & Arsip Faktur",
            description:
              "Menyusun arsip faktur, bukti penerimaan, dan rekap mutasi stok (LPLPO) dengan rapi serta bebas selisih hitung.",
          },
        ],
      },
      ...buildFarTeacherObjectives("FAR_PKM"),
    ],
  },

  // --------------------------------------------------------------------------
  // TKJ (3 Bidang DUDI — dari TKJ - Panduan Perencanaan PKL.pdf)
  // --------------------------------------------------------------------------
  TKJ_ISP_2026: {
    id: "TKJ_ISP_2026",
    category: "TKJ",
    shortTitle: "TKJ — ISP / Telekomunikasi",
    dudiSector: "Internet Service Provider (ISP), FTTH & Telekomunikasi",
    pageRef: "Hal. 1–6, 24–26",
    label:
      "TKJ: ISP / Telekomunikasi — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TKJ_PROGRAM,
    concentration: TKJ_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 1 (Fiber Optik FTTH, Hal. 3), Bidang 2 (Network Admin, Hal. 4), Bidang 3 (NOC & Monitoring, Hal. 5), dan Bidang 4 (Wireless & Radio Link, Hal. 6), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TKJ_ISP_TP1",
        title:
          "Melaksanakan instalasi, penarikan kabel, terminasi/splicing Fiber Optik (FTTH) atau perangkat wireless pelanggan, pengujian redaman (OPM/OTDR), serta aktivasi CPE/ONT sesuai SOP dan K3LH.",
        description:
          "Adaptasi resmi Bidang 1 (Teknisi Fiber Optik FTTH, Hal. 3) & Bidang 4 (Field Engineer Wireless, Hal. 6) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 6",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang latihan pengupasan, cleaving, splicing/terminasi konektor di workshop/lab staging serta verifikasi prosedur APD/K3LH sebelum diterjunkan ke lokasi pelanggan.",
        indicators: [
          {
            category: "APD & K3LH Lapangan",
            description:
              "Mengenakan APD sesuai lokasi kerja (rompi, sepatu safety, sarung tangan, helm/harness bila area tinggi) dan mematuhi K3LH pecahan serat optik.",
          },
          {
            category: "Work Order & Peta Optik",
            description:
              "Membaca Work Order (WO), core map/jalur ODP, atau hasil site survey (Line of Sight) serta menyiapkan alat ukur & material lengkap.",
          },
          {
            category: "Penarikan & Perapian Kabel",
            description:
              "Menarik kabel drop core/UTP outdoor dari ODP ke lokasi pelanggan dengan memperhatikan bending radius, clamping, dan kerapian jalur.",
          },
          {
            category: "Pengupasan & Cleaving",
            description:
              "Mengupas jaket/coating serat optik, membersihkan dengan alkohol/tisu khusus, dan memotong serat presisi menggunakan cleaver.",
          },
          {
            category: "Splicing / Terminasi",
            description:
              "Melakukan penyambungan fusion splicing (atau pemasangan fast connector/RJ45 outdoor) sesuai standar redaman dan pelindung sleeve.",
          },
          {
            category: "Pengujian Optik / Sinyal",
            description:
              "Mengukur daya terima/redaman optik menggunakan OPM/VFL (atau level sinyal radio dBm) hingga memenuhi ambang batas SLA ISP.",
          },
          {
            category: "Instalasi & Aktivasi ONT/CPE",
            description:
              "Memasang roset/OTP serta perangkat ONT/router/radio pelanggan secara rapi dan memeriksa status indikator koneksi (PON/LOS/WAN).",
          },
          {
            category: "Pelabelan Jalur",
            description:
              "Memasang label identitas kabel/ID pelanggan pada ODP, patch cord, dan perangkat CPE sesuai standar penamaan perusahaan.",
          },
          {
            category: "Dokumentasi Eviden",
            description:
              "Memotret bukti hasil instalasi, pembacaan OPM, dan hasil speedtest serta mengisi Berita Acara Aktivasi (BAA).",
          },
          {
            category: "Etika Klien & Limbah Kaca",
            description:
              "Membuang potongan serat kaca ke wadah khusus (sharps container), merapikan lokasi, dan berkomunikasi sopan kepada pelanggan.",
          },
          {
            category: "Pelabelan Patch Cord & ODP",
            description:
              "Memberikan label identitas pelanggan/port secara jelas dan tahan cuaca pada dropcore, rosette, maupun ODP sesuai standar ISP.",
          },
          {
            category: "Dokumentasi Foto & Uji Redaman",
            description:
              "Mendokumentasikan hasil ukur OPM (dBm) dan foto kerapian instalasi sebagai bukti serah terima aktivasi pada laporan teknisi.",
          },
        ],
      },
      {
        code: "TKJ_ISP_TP2",
        title:
          "Melaksanakan konfigurasi perangkat router/switch (IP, VLAN, PPPoE, NAT, QoS) serta dukungan monitoring NOC, penanganan tiket gangguan, dan eskalasi sesuai SLA.",
        description:
          "Adaptasi resmi Bidang 2 (Network Admin, Hal. 4) & Bidang 3 (NOC & Monitoring Support, Hal. 5) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 4–5",
        isVerbatim: false,
        defaultFollowUp:
          "Simulasi ulang konfigurasi router staging (IP/VLAN/NAT/bandwidth) dan pencatatan alur eskalasi tiket gangguan pada lab staging bersama engineer senior.",
        indicators: [
          {
            category: "Pengalamatan IP & Subnet",
            description:
              "Menghitung dan menerapkan skema pengalamatan IPv4 (CIDR/VLSM), gateway, dan DNS sesuai alokasi topologi ISP.",
          },
          {
            category: "Konfigurasi Dasar Router",
            description:
              "Melakukan staging router (MikroTik/Cisco/Ruijie): identitas perangkat, keamanan akses akun/port, NTP, dan konfigurasi interface.",
          },
          {
            category: "VLAN & Switching",
            description:
              "Mengonfigurasi port access/trunk dan segmentasi VLAN sederhana sesuai lembar kerja (jobsheet) supervisi.",
          },
          {
            category: "PPPoE / DHCP & NAT",
            description:
              "Mengonfigurasi layanan koneksi pelanggan (PPPoE client/DHCP server/NAT masquerade) serta uji konektivitas internet.",
          },
          {
            category: "Manajemen Bandwidth (QoS)",
            description:
              "Menerapkan pembatasan kecepatan (queue/rate-limit) sesuai paket layanan dan memverifikasi hasilnya melalui speedtest.",
          },
          {
            category: "Keamanan & Firewall Dasar",
            description:
              "Menerapkan filter rule dasar, menonaktifkan service tidak perlu, dan mengganti password default perangkat.",
          },
          {
            category: "Monitoring NMS (NOC)",
            description:
              "Memantau status link backbone/POP/OLT/pelanggan secara berkala pada dashboard NMS (mis. Zabbix/The Dude/PRTG/Grafana).",
          },
          {
            category: "Ticketing & Diagnostik Awal",
            description:
              "Mencatat laporan gangguan pada sistem tiket serta melakukan pengecekan awal (ping, traceroute, cek redaman/status PPPoE).",
          },
          {
            category: "Backup & Dokumentasi",
            description:
              "Melakukan backup file konfigurasi perangkat secara aman serta memperbarui catatan topologi/log penyelesaian tiket.",
          },
          {
            category: "Kepatuhan NDA & Eskalasi",
            description:
              "Menjaga kerahasiaan kredensial/IP publik klien (NDA) dan segera mengeskalasi gangguan kritis kepada engineer NOC.",
          },
          {
            category: "Backup Konfigurasi & Uji Ping",
            description:
              "Melakukan ekspor backup konfigurasi perangkat sebelum/sesudah perubahan serta menguji konektivitas end-to-end dan latensi layanan.",
          },
          {
            category: "Dokumentasi Tiket & SLA",
            description:
              "Mencatat akar masalah gangguan, langkah pemecahan, dan waktu penyelesaian pada sistem ticketing NOC secara jelas.",
          },
        ],
      },
      ...buildTkjTeacherObjectives("TKJ_ISP"),
    ],
  },

  TKJ_INTEGRATOR_2026: {
    id: "TKJ_INTEGRATOR_2026",
    category: "TKJ",
    shortTitle: "TKJ — System Integrator & DC",
    dudiSector: "System Integrator (SI), Kontraktor IT, CCTV & Data Center",
    pageRef: "Hal. 1–2, 4, 7–9, 24–26",
    label:
      "TKJ: System Integrator & Data Center — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TKJ_PROGRAM,
    concentration: TKJ_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 5 (System & Server Admin, Hal. 7), Bidang 6 (Kabel Terstruktur & Data Center, Hal. 8), dan Bidang 7 (Keamanan Jaringan & IP CCTV, Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TKJ_SI_TP1",
        title:
          "Melaksanakan instalasi kabel terstruktur (UTP Cat6/FO), terminasi patch panel & faceplate, penataan rak server (rack dressing), serta pengujian konektivitas sesuai shop drawing.",
        description:
          "Adaptasi resmi Bidang 6 (Infrastruktur Kabel Terstruktur & Data Center, Hal. 8) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 8",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang latihan crimping/punch-down standar TIA/EIA-568, perapian kabel rak, dan verifikasi uji LAN tester pada papan latihan workshop.",
        indicators: [
          {
            category: "K3LH & APD Proyek",
            description:
              "Mengenakan APD sesuai area proyek/data center, menjaga keselamatan alat listrik/bor/tangga, dan mencegah muatan statis (ESD).",
          },
          {
            category: "Shop Drawing & BoQ",
            description:
              "Membaca gambar jalur kabel (shop drawing), rack elevation, serta mencocokkan daftar material (BoQ) sebelum pemasangan.",
          },
          {
            category: "Penarikan Jalur Kabel",
            description:
              "Menarik kabel UTP/STP (Cat6/Cat6A) melalui tray, ducting, atau pipa conduit secara rapi tanpa tertekuk/tertarik paksa.",
          },
          {
            category: "Terminasi RJ45 & Modular",
            description:
              "Melakukan crimping RJ45 dan terminasi punch-down pada patch panel/modular jack faceplate sesuai standar TIA/EIA-568B.",
          },
          {
            category: "Pemasangan Rack & PDU",
            description:
              "Membantu pemasangan switch, patch panel, cable management, dan PDU ke dalam rak server dengan posisi sejajar dan kuat.",
          },
          {
            category: "Cable Management",
            description:
              "Merapikan bundel patch cord di dalam rak (dressing) menggunakan velcro tie agar sirkulasi udara tetap baik.",
          },
          {
            category: "Pelabelan Standar",
            description:
              "Memberi label permanen yang seragam pada kedua ujung kabel, port patch panel, dan titik outlet ruangan.",
          },
          {
            category: "Pengujian Kabel",
            description:
              "Menguji seluruh titik terminasi menggunakan LAN tester/cable certifier hingga seluruh pin/wiremap lolos tanpa error.",
          },
          {
            category: "As-Built Documentation",
            description:
              "Mencatat tabel mapping port (port switch ↔ patch panel ↔ ruang) dan foto hasil kerja untuk dokumen as-built.",
          },
          {
            category: "Kebersihan & Aset Alat",
            description:
              "Membersihkan sisa potongan kabel/debu di area klien/data center dan mengembalikan seluruh perkakas lengkap.",
          },
          {
            category: "Standar Radius Tekuk & Label Port",
            description:
              "Memastikan penarikan kabel mematuhi batas radius tekuk serta seluruh port patch panel dan faceplate berlabel sesuai peta topologi.",
          },
          {
            category: "Pencatatan Hasil Uji Konektivitas",
            description:
              "Merekam hasil pengujian wiremap LAN tester/sertifikasi kabel untuk dilampirkan dalam berita acara serah terima proyek.",
          },
        ],
      },
      {
        code: "TKJ_SI_TP2",
        title:
          "Melaksanakan instalasi dasar server/virtualisasi, segmentasi VLAN & firewall keamanan jaringan, serta integrasi perangkat IP CCTV (NVR/PoE) dan access point.",
        description:
          "Adaptasi resmi Bidang 2 (Network, Hal. 4), Bidang 5 (System & Server, Hal. 7), & Bidang 7 (Keamanan & IP Surveillance, Hal. 9) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 4, 7, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Simulasi ulang instalasi OS server/VM, konfigurasi VLAN + rule firewall dasar, serta aktivasi kamera IP ke NVR pada lingkungan lab staging.",
        indicators: [
          {
            category: "Instalasi OS Server",
            description:
              "Membantu instalasi dan pembaruan dasar OS server (Linux Ubuntu/Debian atau Windows Server) pada perangkat/VM staging.",
          },
          {
            category: "Pengenalan Virtualisasi",
            description:
              "Membuat atau memantau mesin virtual (Proxmox/VMware/Hyper-V) serta memeriksa alokasi CPU, RAM, storage, dan jaringan.",
          },
          {
            category: "Layanan Jaringan Dasar",
            description:
              "Membantu konfigurasi layanan dasar server (IP statis, SSH key/port, DHCP, DNS lokal, atau file sharing/SMB).",
          },
          {
            category: "VLAN & Wi-Fi Terkelola",
            description:
              "Mengonfigurasi pemisahan segmen VLAN (staf/tamu/CCTV) dan adopsi Access Point terkelola sesuai rancangan proyek.",
          },
          {
            category: "Firewall & Akses Aman",
            description:
              "Menerapkan filter rule firewall dasar, blokir port rawan, dan membantu pengujian koneksi VPN antar-lokasi (di bawah supervisi).",
          },
          {
            category: "Instalasi Fisik IP CCTV",
            description:
              "Memasang bracket dan kamera IP/PoE di titik pantau sesuai sudut pandang (FoV), kerapian waterproof box, dan keamanan jalur.",
          },
          {
            category: "Konfigurasi NVR & Rekaman",
            description:
              "Mengatur alamat IP kamera, menambahkan ke NVR/VMS, sinkronisasi waktu (NTP), serta jadwal rekaman & retensi hard disk.",
          },
          {
            category: "Uji Commissioning (UAT)",
            description:
              "Memverifikasi tampilan live view, playback rekaman, backup daya UPS, dan konektivitas jaringan lintas segmen.",
          },
          {
            category: "Backup & Serah Terima",
            description:
              "Menyimpan cadangan konfigurasi serta menyusun daftar inventaris IP/MAC address dan serial number perangkat proyek.",
          },
          {
            category: "Keamanan Kredensial & NDA",
            description:
              "Mengganti sandi bawaan pabrik perangkat dengan sandi kuat serta menjaga kerahasiaan rekaman/topologi klien.",
          },
          {
            category: "Uji Redundansi & Failover Dasar",
            description:
              "Melakukan pengujian konektivitas lintas VLAN, akses remote IP CCTV/NVR, serta fungsi backup power/UPS secara sistematis.",
          },
          {
            category: "Serah Terima Topologi & Dokumentasi",
            description:
              "Menyusun daftar IP perangkat, port mapping, dan backup konfigurasi terbaru sebagai dokumen dokumentasi integrasi sistem.",
          },
        ],
      },
      ...buildTkjTeacherObjectives("TKJ_SI"),
    ],
  },

  TKJ_IT_SUPPORT_2026: {
    id: "TKJ_IT_SUPPORT_2026",
    category: "TKJ",
    shortTitle: "TKJ — IT Support Enterprise",
    dudiSector: "Divisi IT Perkantoran, Bank, RS, Hotel, Kampus & Servis PC",
    pageRef: "Hal. 1–2, 4, 7, 10, 24–26",
    label:
      "TKJ: Divisi IT Support Enterprise — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TKJ_PROGRAM,
    concentration: TKJ_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (rekomendasi panduan 60%–70% : 30%–40%): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 8 (IT Support & Endpoint, Hal. 10) dikombinasikan dengan Bidang 2 & 5 (LAN/WLAN & Backup Dasar, Hal. 4 & 7), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TKJ_IT_TP1",
        title:
          "Melaksanakan perakitan, perawatan preventif, instalasi OS/aplikasi/driver, serta troubleshooting perangkat keras & lunak endpoint (PC, laptop, printer) secara aman.",
        description:
          "Adaptasi resmi Bidang 8 (IT Support & Endpoint Network Technician, Hal. 10) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 10",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang alur diagnosis sistematis (hardware vs software), instalasi OS bersih dengan driver lengkap, dan prosedur backup data sebelum perbaikan.",
        indicators: [
          {
            category: "K3LH & Anti-Statis",
            description:
              "Memutus sumber listrik, menerapkan pengamanan ESD, serta menata baut dan komponen dengan rapi saat membongkar perangkat.",
          },
          {
            category: "Diagnosis Awal",
            description:
              "Mengidentifikasi gejala gangguan PC/laptop (POST, BSOD, lambat, overheat, periferal) secara sistematis sebelum mengganti komponen.",
          },
          {
            category: "Perawatan Preventif",
            description:
              "Membersihkan debu internal (kipas/heatsink), mengganti pasta termal bila perlu, dan memeriksa kesehatan SSD/HDD/RAM.",
          },
          {
            category: "Backup Data Pengguna",
            description:
              "Memastikan data penting pengguna dicadangkan terlebih dahulu dan dikonfirmasi sebelum instalasi ulang/penggantian storage.",
          },
          {
            category: "Instalasi OS & Partisi",
            description:
              "Menginstalasi sistem operasi (Windows/Linux) resmi sesuai standar organisasi dengan pengaturan partisi, bahasa, dan zona waktu tepat.",
          },
          {
            category: "Driver & Aplikasi Standar",
            description:
              "Memasang driver perangkat resmi, aplikasi perkantoran, browser, serta software antivirus/endpoint protection tanpa aplikasi bajakan.",
          },
          {
            category: "Printer & Periferal",
            description:
              "Menginstal, membagikan (sharing), dan menangani gangguan ringan printer/scanner (paper jam, driver, tinta/toner, antrean cetak).",
          },
          {
            category: "Keamanan Endpoint",
            description:
              "Mengaktifkan pembaruan sistem (security update), firewall lokal, akun pengguna standar, dan kunci layar otomatis.",
          },
          {
            category: "Uji Fungsi Menyeluruh",
            description:
              "Memeriksa audio, kamera, USB, tampilan, baterai, dan aplikasi utama sebelum menyerahkan kembali unit ke pengguna.",
          },
          {
            category: "Berita Acara & Etika",
            description:
              "Menjaga privasi file pribadi pengguna, membersihkan unit, dan mengisi log pekerjaan/tanda terima perangkat.",
          },
          {
            category: "Verifikasi K3 ESD & Keselamatan Daya",
            description:
              "Memutus sumber daya listrik dan menggunakan prosedur anti-statik (ESD) sebelum membongkar perangkat keras komputer/laptop.",
          },
          {
            category: "Uji Burn-In & Kelengkapan Driver",
            description:
              "Memastikan seluruh driver perangkat keras, port I/O, koneksi jaringan, serta suhu kerja stabil setelah perakitan atau perbaikan.",
          },
        ],
      },
      {
        code: "TKJ_IT_TP2",
        title:
          "Melaksanakan pemeliharaan & troubleshooting jaringan lokal (LAN/Wi-Fi), dukungan helpdesk (ticketing/remote), inventarisasi aset IT, serta backup data berkala.",
        description:
          "Adaptasi resmi Bidang 8 (Endpoint Network, Hal. 10), Bidang 2 (LAN/WLAN, Hal. 4), & Bidang 5 (Backup Dasar, Hal. 7) Panduan PKL TKJ 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 4, 7, 10",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan praktik diagnosis jaringan LAN/Wi-Fi (ipconfig/ping/tracert/crimping), dokumentasi tiket helpdesk, dan pencatatan inventaris aset IT.",
        indicators: [
          {
            category: "Perbaikan Kabel Patch",
            description:
              "Membuat atau memperbaiki kabel patch UTP (RJ45) sesuai standar TIA/EIA-568B dan mengujinya dengan LAN tester.",
          },
          {
            category: "Pengaturan Jaringan Klien",
            description:
              "Mengonfigurasi koneksi LAN/Wi-Fi, IP DHCP/statis, DNS, proxy (bila ada), serta akses folder bersama/printer jaringan.",
          },
          {
            category: "Troubleshooting Koneksi",
            description:
              "Mendiagnosis gangguan koneksi jaringan pengguna menggunakan perintah dasar (ipconfig/ip a, ping, nslookup, tracert).",
          },
          {
            category: "Pemeliharaan Wi-Fi/AP",
            description:
              "Membantu pengecekan jangkauan sinyal Wi-Fi, restart terkendali, dan pelaporan perangkat jaringan/UPS bermasalah.",
          },
          {
            category: "Layanan Helpdesk Ramah",
            description:
              "Menerima laporan kendala pengguna secara sabar, sopan, komunikatif, dan menjelaskan solusi dengan bahasa mudah dipahami.",
          },
          {
            category: "Pencatatan Tiket & SLA",
            description:
              "Mencatat setiap permintaan bantuan (pelapor, keluhan, tindakan, status selesai/eskalasi) secara tertib sesuai prioritas.",
          },
          {
            category: "Dukungan Akses/Akun",
            description:
              "Membantu panduan reset sandi, konfigurasi email kantor, atau aplikasi rapat daring di bawah pengawasan staf IT.",
          },
          {
            category: "Inventarisasi Aset IT",
            description:
              "Memperbarui daftar inventaris aset IT (tag aset, spesifikasi, serial number, lokasi, pengguna, dan kondisi).",
          },
          {
            category: "Asistensi Backup Data",
            description:
              "Membantu pengecekan jadwal backup rutin data kerja (NAS/cloud/eksternal) serta verifikasi ketersediaan ruang penyimpanan.",
          },
          {
            category: "Kepatuhan & Kerapian",
            description:
              "Menjaga kerahasiaan akun/data perusahaan (NDA), merapikan ruang server/workshop IT (5R), dan bekerja kolaboratif.",
          },
          {
            category: "Verifikasi Backup & Pemulihan Data",
            description:
              "Menguji keterbacaan berkas hasil pencadangan (backup) secara berkala agar data operasional siap dipulihkan bila terjadi insiden.",
          },
          {
            category: "Pelabelan & Pembaruan Aset IT",
            description:
              "Memperbarui pencatatan nomor seri, kondisi hardware, dan lokasi pengguna perangkat pada buku/sistem inventaris aset IT.",
          },
        ],
      },
      ...buildTkjTeacherObjectives("TKJ_IT"),
    ],
  },

  // --------------------------------------------------------------------------
  // TSM (3 Bidang DUDI — dari TSM - Panduan Perencanaan PKL.pdf)
  // --------------------------------------------------------------------------
  TSM_BENGKEL_RESMI_2026: {
    id: "TSM_BENGKEL_RESMI_2026",
    category: "TSM",
    shortTitle: "TSM — Bengkel Resmi / 3S (4 TP)",
    dudiSector: "Dealer Resmi 3S (AHASS, Yamaha, Suzuki, Kawasaki, dll.)",
    pageRef: "Hal. 1–6, 8, 24–26",
    label:
      "TSM: Bengkel Resmi / Dealer 3S — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TSM_PROGRAM,
    concentration: TSM_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30% (Panduan TSM tersendiri 26 hal.): 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 1 (Servis Berkala, Hal. 3), Bidang 3 (Kelistrikan & EFI Diagnostic, Hal. 5), Bidang 4 (Sasis & Rem, Hal. 6), dan Bidang 6 (Final Inspection, Hal. 8), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TSM_RESMI_TP1",
        title:
          "Melaksanakan pemeliharaan berkala (tune-up), perawatan transmisi CVT/rantai, serta pemeriksaan sasis & pengereman sesuai PKB, BPR, K3LH, dan budaya 5R bengkel resmi.",
        description:
          "Adaptasi resmi Bidang 1 (Servis Berkala, Hal. 3), Bidang 4 (Sasis/Rem, Hal. 6), & Bidang 6 (Final Inspection, Hal. 8) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3, 6, 8",
        isVerbatim: false,
        defaultFollowUp:
          "Ditempatkan sebagai asisten mekanik senior dan wajib mengulang simulasi item servis berkala pada unit latihan hingga lulus standar keselamatan & BPR bengkel resmi.",
        indicators: [
          {
            category: "APD, K3LH & Persiapan",
            description:
              "Mengenakan wearpack rapi dan sepatu safety, memasang fender cover, serta menyiapkan tool tray, majun, dan wadah oli bekas.",
          },
          {
            category: "Analisis PKB & BPR",
            description:
              "Membaca Perintah Kerja Bengkel (PKB/Work Order) dan mencocokkan spesifikasi teknis servis pada Buku Pedoman Reparasi (BPR).",
          },
          {
            category: "Penggantian Oli & Saringan",
            description:
              "Menguras oli menggunakan kunci shock/ring tepat, mengganti ring/seal bila perlu, dan mengisi volume oli sesuai spesifikasi dipstick.",
          },
          {
            category: "Filter Udara & Busi",
            description:
              "Memeriksa/membersihkan filter udara sesuai tipe (kering/viscous) serta memeriksa kondisi dan celah busi dengan feeler gauge.",
          },
          {
            category: "Celah Katup / Idle",
            description:
              "Membantu pemeriksaan putaran stasioner atau penyetelan celah katup/free play gas sesuai spesifikasi BPR di bawah supervisi.",
          },
          {
            category: "Perawatan CVT / Rantai",
            description:
              "Membersihkan dan memeriksa keausan komponen CVT (v-belt, roller, kampas ganda) atau menyetel kekencangan & kelurusan rantai roda.",
          },
          {
            category: "Sistem Pengereman",
            description:
              "Memeriksa ketebalan kampas rem, kondisi cakram, tinggi minyak rem, serta menyetel jarak main bebas tuas/pedal rem.",
          },
          {
            category: "Ban, Suspensi & Kemudi",
            description:
              "Memeriksa tekanan dan keausan ban, kebocoran sil sokbreker, bearing roda, serta kelancaran kemudi (komstir).",
          },
          {
            category: "Pengencangan Torsi & QC",
            description:
              "Mengencangkan baut kritis (as roda, kaliper, puli) sesuai torsi standar menggunakan kunci momen dan melakukan cek akhir PKB.",
          },
          {
            category: "5R, Limbah B3 & Unit Bersih",
            description:
              "Membersihkan unit motor dari noda tangan/oli, memilah limbah B3, serta mengembalikan alat lengkap ke stall kerja.",
          },
          {
            category: "Pemeriksaan Torsi & Kebocoran Ulang",
            description:
              "Memastikan seluruh baut penguras oli, as roda, dan mur CVT dikencangkan memakai kunci momen sesuai nilai torsi pada BPR serta bebas rembesan.",
          },
          {
            category: "Uji Jalan / Final Check Dasar",
            description:
              "Melakukan pemeriksaan fungsi rem, kelancaran tuas gas, lampu-lampu, dan stasioner mesin bersama instruktur sebelum unit diserahkan.",
          },
        ],
      },
      {
        code: "TSM_RESMI_TP2",
        title:
          "Melaksanakan pemeriksaan sistem kelistrikan (baterai, pengisian, penerangan) serta diagnosis & perawatan sistem injeksi elektronik (EFI) menggunakan alat ukur dan diagnostic scanner.",
        description:
          "Adaptasi resmi Bidang 3 (Kelistrikan & EFI/EMS Diagnostic Specialist, Hal. 5) & Bidang 5/7 (Komunikasi SA/Part, Hal. 7 & 9) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5, 7, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan ulang penggunaan multimeter, pembacaan kode DTC/live data diagnostic scanner, dan pemeriksaan tekanan bahan bakar pada unit simulasi.",
        indicators: [
          {
            category: "Keselamatan Kelistrikan",
            description:
              "Melepas/memasang terminal baterai dengan urutan benar (negatif dulu saat lepas) untuk mencegah korsleting dan kerusakan ECU.",
          },
          {
            category: "Pengukuran Baterai & Pengisian",
            description:
              "Mengukur tegangan statis baterai dan tegangan pengisian (charging) pada RPM standar menggunakan multimeter secara akurat.",
          },
          {
            category: "Penerangan, Sinyal & Sekring",
            description:
              "Memeriksa fungsi lampu utama, sein, rem, klakson, starter, panel instrumen, serta kondisi sekring dan soket kabel.",
          },
          {
            category: "Koneksi Diagnostic Scanner",
            description:
              "Menghubungkan diagnostic scanner (HDS/YDT/SDS/universal) ke soket DLC secara benar dan aman tanpa merusak pin konektor.",
          },
          {
            category: "Pembacaan & Analisis DTC",
            description:
              "Membaca kode kedipan MIL atau Diagnostic Trouble Code (DTC) serta menelusuri arti gangguan berdasarkan BPR.",
          },
          {
            category: "Live Data Sensor EFI",
            description:
              "Memantau parameter data list sensor utama (TPS, EOT/ECT, O2, MAP/IAT, injektor, voltase) dibandingkan standar pabrik.",
          },
          {
            category: "Pembersihan Throttle Body",
            description:
              "Membantu perawatan/pembersihan throttle body dan saluran intake secara hati-hati tanpa merusak sensor/seal.",
          },
          {
            category: "Sistem Bahan Bakar (EFI)",
            description:
              "Memeriksa kondisi selang/saringan bahan bakar serta membantu pengujian tekanan fuel pump dengan fuel pressure gauge (di bawah supervisi).",
          },
          {
            category: "Reset ECM/TP & Verifikasi",
            description:
              "Melakukan penghapusan histori DTC dan reset ECM/sensor TP/altitude sesuai prosedur lalu memastikan MIL padam normal.",
          },
          {
            category: "Catatan & Rekomendasi Part",
            description:
              "Mencatat hasil ukur pada lembar jobsheet/PKB dan melaporkan rekomendasi penggantian suku cadang ke Kepala Mekanik/SA.",
          },
          {
            category: "Keselamatan Kelistrikan & Memori ECU",
            description:
              "Memutus kunci kontak/sekring utama dengan benar saat melepas soket sensor agar tidak memicu kode kegagalan palsu (MIL) pada ECU.",
          },
          {
            category: "Reset ECM & Validasi Pasca-Perbaikan",
            description:
              "Melakukan penghapusan riwayat kode DTC/reset ECM sesuai BPR setelah perbaikan dan memastikan indikator MIL padam normal.",
          },
        ],
      },
      ...buildTsmTeacherObjectives("TSM_RESMI"),
    ],
  },

  TSM_BENGKEL_UMUM_2026: {
    id: "TSM_BENGKEL_UMUM_2026",
    category: "TSM",
    shortTitle: "TSM — Bengkel Umum & Overhaul",
    dudiSector: "Bengkel Mandiri, Multi-Merek, Tune-Up & Overhaul Mesin",
    pageRef: "Hal. 1–6, 9, 24–26",
    label:
      "TSM: Bengkel Umum / Multi-Merek — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TSM_PROGRAM,
    concentration: TSM_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 1 (Servis Ringan, Hal. 3), Bidang 2 (Overhaul Mesin & Transmisi, Hal. 4), Bidang 4 (Sasis/Suspensi/Rem, Hal. 6), dan Bidang 7 (Pengelolaan Suku Cadang, Hal. 9), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TSM_UMUM_TP1",
        title:
          "Melaksanakan servis mesin multi-merek serta asistensi bongkar-pasang, pengukuran keausan, dan perakitan komponen mesin/transmisi (top/full overhaul) secara teliti.",
        description:
          "Adaptasi resmi Bidang 1 (Servis Berkala, Hal. 3) & Bidang 2 (Overhaul Mesin & Transmisi, Hal. 4) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 3–4",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan teknik pengukuran jangka sorong/mikrometer, penataan urutan baut & komponen mesin pada baki, serta pemasangan top timing secara tepat.",
        indicators: [
          {
            category: "APD & K3 Bengkel",
            description:
              "Menggunakan pakaian kerja/wearpack, sepatu tertutup/safety, dan menjaga area kerja bebas tumpahan oli/bensin serta sumber api.",
          },
          {
            category: "Identifikasi Keluhan",
            description:
              "Membantu memeriksa gejala kerusakan mesin (suara kasar, asap putih/hitam, bocor oli, susah hidup, atau tenaga berkurang).",
          },
          {
            category: "Servis Rutin Multi-Merek",
            description:
              "Melaksanakan penggantian oli, busi, filter udara, perawatan karburator/throttle body, serta pemeriksaan sistem pendingin (radiator).",
          },
          {
            category: "Pembongkaran Sistematis",
            description:
              "Melepas bodi dan komponen mesin secara urut menggunakan kunci/SST yang tepat tanpa merusak kepala baut atau klip bodi.",
          },
          {
            category: "Penataan Komponen",
            description:
              "Mengelompokkan baut, mur, dan komponen bongkaran ke dalam wadah/baki terpisah agar tidak tertukar atau hilang.",
          },
          {
            category: "Pembersihan & Inspeksi",
            description:
              "Membersihkan kerak karbon/sisa paking tanpa menggores permukaan bidang rata serta memeriksa visual keausan/retakan.",
          },
          {
            category: "Pengukuran Presisi",
            description:
              "Membantu mengukur keausan komponen (piston, ring, silinder, kampas kopling, roller/v-belt) dengan jangka sorong/feeler gauge.",
          },
          {
            category: "Perakitan & Tanda Timing",
            description:
              "Membantu pemasangan gasket/seal baru, pelumasan komponen gerak, penyetelan tanda top timing, dan pengencangan baut menyilang.",
          },
          {
            category: "Uji Hidup & Kebocoran",
            description:
              "Memeriksa kelancaran putaran mesin, suara abnormal, sirkulasi oli/coolant, dan memastikan tidak ada kebocoran setelah dirakit.",
          },
          {
            category: "Manajemen Alat & 5R",
            description:
              "Membersihkan kunci/alat ukur, membuang oli bekas/limbah B3 ke drum khusus, dan merapikan area kerja setelah selesai.",
          },
          {
            category: "Verifikasi Celah & Tanda Top Timing",
            description:
              "Memastikan penyetelan celah katup, ketepatan tanda top TMA/rantai keteng, serta kekencangan baut kepala silinder sesuai spesifikasi pabrik.",
          },
          {
            category: "Uji Kompresi, Pelumasan & Suara Mesin",
            description:
              "Memeriksa sirkulasi oli naik, bebas suara abnormal, dan tidak adanya kebocoran kompresi atau paking saat mesin dihidupkan awal.",
          },
        ],
      },
      {
        code: "TSM_UMUM_TP2",
        title:
          "Melaksanakan perbaikan sistem sasis (suspensi, kemudi, roda, rem hidrolik/tromol), kelistrikan dasar, serta administrasi permintaan suku cadang dan layanan pelanggan.",
        description:
          "Adaptasi resmi Bidang 3 (Kelistrikan Dasar, Hal. 5), Bidang 4 (Sasis/Suspensi/Rem, Hal. 6), & Bidang 5/7 (Layanan & Partman, Hal. 7 & 9) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 5–7, 9",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan ulang bleeding rem hidrolik, pemeriksaan komstir & bearing roda, pengecekan jalur kelistrikan dasar, dan pencatatan nota suku cadang.",
        indicators: [
          {
            category: "Perawatan Rem Tromol/Cakram",
            description:
              "Memeriksa dan mengganti kampas rem depan/belakang, membersihkan kaliper/tromol, serta memeriksa ketebalan piringan.",
          },
          {
            category: "Minyak Rem & Bleeding",
            description:
              "Melakukan pengurasan/pengisian minyak rem dan bleeding udara palsu rem hidrolik hingga tuas terasa padat tanpa mengenai cat bodi.",
          },
          {
            category: "Roda, Ban & Bearing",
            description:
              "Melepas/memasang roda dengan benar, memeriksa kondisi ban/pentil/pelek, serta mengecek kelonggaran bearing roda.",
          },
          {
            category: "Suspensi & Kemudi",
            description:
              "Membantu perawatan/penggantian sil dan oli sokbreker depan serta pemeriksaan/penyetelan celah komstir (steering stem).",
          },
          {
            category: "Rantai & Gir / Transmisi",
            description:
              "Memeriksa keausan gir dan rantai roda, melumasi, serta menyetel jarak main bebas dan kelurusan roda belakang.",
          },
          {
            category: "Kelistrikan Dasar",
            description:
              "Mengukur tegangan aki dengan multimeter serta mengganti bohlam, sekring, flasher, atau memperbaiki sambungan kabel putus dengan rapi.",
          },
          {
            category: "Uji Jalan / Fungsi Aman",
            description:
              "Memastikan seluruh fungsi rem, lampu, gas, dan kekencangan baut aman sebelum unit diserahkan ke mekanik senior/pelanggan.",
          },
          {
            category: "Pencatatan Suku Cadang",
            description:
              "Mencatat setiap suku cadang, oli, dan bahan habis pakai yang digunakan pada nota/kartu servis tanpa terlewat.",
          },
          {
            category: "Penataan Rak Part",
            description:
              "Membantu menata stok suku cadang, oli, dan bahan kimia bengkel berdasarkan jenis serta prinsip FIFO.",
          },
          {
            category: "Komunikasi Pelanggan",
            description:
              "Menyapa pelanggan dengan sopan, menjaga kebersihan motor pelanggan, dan menunjukkan part bekas saat serah terima.",
          },
          {
            category: "Pengecekan Pengereman & Bleeding Aman",
            description:
              "Memastikan tidak ada angin palsu (air lock) pada sistem rem cakram hidrolik serta jarak bebas tuas rem aman diuji di stall.",
          },
          {
            category: "Pencatatan Part & Etika Bengkel",
            description:
              "Mencatat pemakaian suku cadang dan jasa pada nota/PKB secara jujur serta menjaga keamanan area kerja sesuai prinsip K3LH.",
          },
        ],
      },
      ...buildTsmTeacherObjectives("TSM_UMUM"),
    ],
  },

  TSM_EV_PERAKITAN_2026: {
    id: "TSM_EV_PERAKITAN_2026",
    category: "TSM",
    shortTitle: "TSM — Motor Listrik (EV) & PDI",
    dudiSector: "Bengkel/Dealer Motor Listrik (EV), Konversi & Perakitan",
    pageRef: "Hal. 1–2, 6, 8–10, 24–26",
    label:
      "TSM: Motor Listrik (EV) & Perakitan — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: TSM_PROGRAM,
    concentration: TSM_CONCENTRATION,
    sourceNote:
      "Total 4 TP bobot 70% : 30%: 2 TP Instruktur DUDI (3,5 × 2 = 7,0; masing-masing 10 indikator) dari Bidang 8 (Teknisi Sepeda Motor Listrik EV, Hal. 10), Bidang 4 (Sasis & Rem, Hal. 6), dan Bidang 6 (Final Inspector / Quality Control & PDI, Hal. 8), plus 2 TP Guru verbatim (1,5 × 2 = 3,0, Hal. 24–26).",
    objectives: [
      {
        code: "TSM_EV_TP1",
        title:
          "Menerapkan K3LH tegangan tinggi (LOTO/isolasi) serta melaksanakan pemeriksaan sistem kelistrikan & penggerak motor listrik (baterai/BMS, charger, controller, motor BLDC).",
        description:
          "Adaptasi resmi Bidang 8 (Teknisi Sepeda Motor Listrik / EV Motorcycle Technician, Hal. 10) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 10",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib mengulang prosedur isolasi tegangan tinggi (service plug/MCB/APD isolator) dan simulasi pengukuran tegangan baterai/konektor di bawah pengawasan instruktur EV.",
        indicators: [
          {
            category: "K3 Tegangan Tinggi",
            description:
              "Mengenakan APD isolator (sarung tangan insulasi, sepatu safety non-konduktif), melepas perhiasan logam, dan memasang penanda area kerja EV.",
          },
          {
            category: "Prosedur Isolasi (LOTO)",
            description:
              "Mematikan kunci kontak, memutus MCB/service plug baterai utama, dan menunggu waktu pengosongan kapasitor sebelum bekerja.",
          },
          {
            category: "Identifikasi Komponen EV",
            description:
              "Mengenali fungsi dan jalur kabel baterai utama (oranye/daya), BMS, DC-DC converter, controller, throttle hall, dan motor BLDC.",
          },
          {
            category: "Inspeksi Fisik Baterai",
            description:
              "Memeriksa kondisi fisik pack baterai (kembung, retak, korosi terminal, bau, panas berlebih) serta memastikan penyimpanan aman.",
          },
          {
            category: "Pengukuran Tegangan",
            description:
              "Mengukur tegangan pack baterai dan output DC-DC converter (12V) menggunakan multimeter berperingkat keselamatan (CAT III) secara tepat.",
          },
          {
            category: "Pemeriksaan Charging",
            description:
              "Menguji proses pengisian daya (charger, port pengisian, indikator SoC, suhu) sesuai SOP keselamatan pencegahan kebakaran baterai.",
          },
          {
            category: "Konektor & Wiring Harness",
            description:
              "Memeriksa kekencangan, kekeringan, dan keutuhan isolasi kabel fase motor (U/V/W) serta soket sensor hall/waterproof.",
          },
          {
            category: "Pemeriksaan Controller & Throttle",
            description:
              "Membantu pengecekan respons throttle, sakelar cut-off rem/standar samping, mode berkendara, serta indikator error di panel instrumen.",
          },
          {
            category: "Motor BLDC & Pendinginan",
            description:
              "Memeriksa kelancaran putaran hub/mid-drive motor BLDC, bunyi bearing, kekencangan baut as/torsi, dan kebersihan ventilasi.",
          },
          {
            category: "Penanganan Darurat & Limbah",
            description:
              "Memahami lokasi APAR khusus/prosedur tanggap darurat baterai lithium serta penempatan baterai rusak di zona karantina.",
          },
          {
            category: "Verifikasi Isolasi & Soket Tegangan Tinggi",
            description:
              "Memastikan konektor tegangan tinggi (orange connector) terpasang rapat hingga bunyi klik pengunci dan pengukuran insulasi berada pada batas aman.",
          },
          {
            category: "Dokumentasi Parameter BMS & Logbook EV",
            description:
              "Mencatat pembacaan tegangan total, selisih tegangan antarsel (cell balance), dan suhu baterai secara teliti ke lembar inspeksi EV.",
          },
        ],
      },
      {
        code: "TSM_EV_TP2",
        title:
          "Melaksanakan perakitan/PDI (Pre-Delivery Inspection), perawatan sasis & pengereman, quality control akhir (Final Inspection), serta dokumentasi part/unit.",
        description:
          "Adaptasi resmi Bidang 4 (Sasis/Rem, Hal. 6), Bidang 6 (Final Inspector / QC, Hal. 8), & Bidang 7 (Partman & Toolkeeper, Hal. 9) Panduan PKL TSM 2026.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6, 8–9",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang checklist Pre-Delivery Inspection (PDI), pengecekan torsi baut pengaman sasis/roda, dan pencatatan form QC unit bersama inspector.",
        indicators: [
          {
            category: "Persiapan Alat & Part",
            description:
              "Menyiapkan checklist perakitan/PDI, kunci berinsulasi/kunci momen, serta memeriksa kelengkapan komponen unit sebelum dipasang.",
          },
          {
            category: "Perakitan Komponen Unit",
            description:
              "Memasang aksesori/komponen standar (setang, spion, roda, sepatbor, bodi, breket baterai) secara presisi tanpa goresan.",
          },
          {
            category: "Pengencangan Torsi (Marking)",
            description:
              "Mengencangkan baut kritis (as roda, setang, kaliper, suspensi) sesuai spesifikasi torsi dan memberi tanda paint marker bila diwajibkan.",
          },
          {
            category: "Pemeriksaan Sistem Rem",
            description:
              "Memeriksa fungsi rem depan/belakang, ketebalan kampas, jarak main tuas, serta kerja sakelar cut-off motor saat tuas rem ditekan.",
          },
          {
            category: "Ban, Suspensi & Kemudi",
            description:
              "Menyetel tekanan angin ban sesuai standar, memeriksa kerja suspensi depan-belakang, serta kelancaran gerak kemudi.",
          },
          {
            category: "Cek Kelistrikan Bodi",
            description:
              "Menguji seluruh lampu penerangan, sein, lampu rem, klakson, speedometer, alarm/smart key, dan port USB.",
          },
          {
            category: "Final Inspection / QC Visual",
            description:
              "Memeriksa kerapian celah panel bodi, kondisi cat, stiker spesifikasi, serta kesesuaian nomor rangka & nomor motor/baterai.",
          },
          {
            category: "Uji Fungsi Aman (Dyno/Area Uji)",
            description:
              "Membantu uji putaran roda bebas/uji fungsi dasar (maju, mundur, cut-off standar samping, regeneratif brake) sesuai arahan QC.",
          },
          {
            category: "Dokumentasi PDI & Part",
            description:
              "Mengisi formulir checklist PDI/QC, mencatat serial number baterai/charger, dan membantu inventaris suku cadang di gudang.",
          },
          {
            category: "5R & Serah Terima Unit",
            description:
              "Membersihkan unit hingga siap kirim, menyimpan kembali perkakas rapi, dan menjaga kebersihan lini kerja (5R).",
          },
          {
            category: "Verifikasi Nomor Rangka & Kelengkapan Unit",
            description:
              "Memeriksa kesesuaian nomor rangka, nomor motor penggerak, charger bawaan, buku manual, dan perlengkapan standar pada lembar PDI.",
          },
          {
            category: "Uji Pengereman Regeneratif & Beban Jalan",
            description:
              "Menguji respon throttle, mode berkendara, rem cakram/regeneratif, serta lampu indikator dashboard sesuai standar Final Inspection.",
          },
        ],
      },
      ...buildTsmTeacherObjectives("TSM_EV"),
    ],
  },
};
