import { DKV_PRESETS } from "./dkv-presets";
import { BISMAN_PRESETS } from "./presets-bisman";
import { TEKFAR_PRESETS } from "./presets-tekfar";

export const PRESET_IDS = [
  // DKV (4 bidang × 4 TP + 1 verbatim referensi)
  "DKV_FOTO_VIDEO_2026",
  "DKV_PERCETAKAN_2026",
  "DKV_PERHOTELAN_2026",
  "DKV_AGENSI_2026",
  "DKV_VERBATIM_2026",
  // TKJ (3 bidang × 4 TP)
  "TKJ_ISP_2026",
  "TKJ_INTEGRATOR_2026",
  "TKJ_IT_SUPPORT_2026",
  // Farmasi (3 bidang × 4 TP + 1 referensi Panduan Umum)
  "FAR_APOTEK_2026",
  "FAR_IFRS_2026",
  "FAR_PUSKESMAS_PBF_2026",
  "FARMASI_2026",
  // Layanan Perbankan (3 bidang × 4 TP)
  "BANK_UMUM_2026",
  "BANK_BPR_2026",
  "BANK_LKM_KSP_2026",
  // Akuntansi (3 bidang × 4 TP)
  "AK_KAP_KJA_2026",
  "AK_PERUSAHAAN_2026",
  "AK_KEUANGAN_PEMDA_2026",
  // Bisnis Digital (3 bidang × 4 TP)
  "BD_AGENSI_2026",
  "BD_ECOMMERCE_2026",
  "BD_OMNICHANNEL_2026",
  // Manajemen Perkantoran (3 bidang × 4 TP)
  "MP_KORPORASI_2026",
  "MP_PEMERINTAH_2026",
  "MP_BACKOFFICE_2026",
  // TSM (3 bidang × 4 TP + 1 referensi Panduan Umum)
  "TSM_BENGKEL_RESMI_2026",
  "TSM_BENGKEL_UMUM_2026",
  "TSM_EV_PERAKITAN_2026",
  "TSM_2026",
] as const;

export type PresetId = (typeof PRESET_IDS)[number];
export type PresetCategory =
  | "DKV"
  | "TKJ"
  | "FARMASI"
  | "BANK"
  | "AK"
  | "BD"
  | "MP"
  | "TSM";

export interface PresetIndicator {
  category?: string;
  description: string;
}

export interface PresetLearningObjective {
  code: string;
  title: string;
  description: string;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  weight: number;
  sourcePage: string;
  isVerbatim: boolean;
  defaultFollowUp: string;
  indicators: PresetIndicator[];
}

export interface RubricPreset {
  id: PresetId;
  category: PresetCategory;
  shortTitle: string;
  dudiSector: string;
  pageRef: string;
  label: string;
  programKeahlian: string;
  concentration: string;
  sourceNote: string;
  objectives: PresetLearningObjective[];
}

export const RUBRIC_PRESETS: Record<PresetId, RubricPreset> = {
  ...DKV_PRESETS,
  ...BISMAN_PRESETS,
  ...TEKFAR_PRESETS,

  FARMASI_2026: {
    id: "FARMASI_2026",
    category: "FARMASI",
    shortTitle: "Farmasi — Panduan Umum (6 TP)",
    dudiSector: "Referensi Verbatim Panduan Umum PKL 2026 (Hal. 58–65)",
    pageRef: "Hal. 58–65",
    label: "Konsentrasi Farmasi Klinis & Komunitas (Panduan Umum 2026 Hal. 58–65)",
    programKeahlian: "Teknologi Farmasi",
    concentration: "Layanan Penunjang Kefarmasian Klinis dan Komunitas",
    sourceNote:
      "TP Pelayanan Resep (20 indikator), TP Disiplin/Logbook (8 indikator), dan TP Presentasi Alur Bisnis (8 indikator) diambil verbatim dari Panduan PKL SMK 2026 Hal. 58–63. TP Farmakologi Dasar, Swamedikasi, dan Administrasi Farmasi menggunakan judul resmi Hal. 64–65 dengan indikator awal yang dapat disesuaikan.",
    objectives: [
      {
        code: "FARMASI_TP_RESEP",
        title: "Melaksanakan pelayanan resep sesuai prosedur kerja",
        description:
          "Asesmen observasi proses oleh Instruktur Dunia Kerja (Verbatim Panduan 2026 Hal. 58–59, 20 sub-indikator).",
        assessorRole: "INSTRUCTOR",
        weight: 2,
        sourcePage: "Hal. 58–60",
        isVerbatim: true,
        defaultFollowUp:
          "Mendapat pendampingan intensif dari guru pembimbing dan instruktur dunia kerja; wajib mengulang praktik hingga memenuhi standar pelayanan kefarmasian.",
        indicators: [
          {
            category: "Persiapan pelayanan resep",
            description: "Murid membaca dan memahami resep sebelum menyiapkan obat",
          },
          {
            category: "Persiapan pelayanan resep",
            description: "Murid memeriksa kelengkapan informasi pada resep",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid menyiapkan bahan obat sesuai dengan resep",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid menyiapkan alat yang diperlukan untuk peracikan obat",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid meracik obat dalam resep sesuai dengan SOP",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid menyiapkan wadah atau kemasan obat dengan benar",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid menulis etiket obat dengan jelas dan lengkap",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid menempelkan etiket pada kemasan obat dengan benar",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid memeriksa kembali kesesuaian obat dengan resep",
          },
          {
            category: "Penyiapan dan peracikan obat",
            description: "Murid memastikan jumlah obat yang diberikan sudah sesuai dengan resep",
          },
          {
            category: "Penyerahan obat kepada pasien",
            description: "Murid menyapa pasien dengan sopan",
          },
          {
            category: "Penyerahan obat kepada pasien",
            description: "Murid menyerahkan obat kepada pasien dengan sikap ramah",
          },
          {
            category: "Pemberian informasi obat",
            description: "Murid menjelaskan nama atau jenis obat kepada pasien",
          },
          {
            category: "Pemberian informasi obat",
            description: "Murid menjelaskan aturan pakai obat",
          },
          {
            category: "Pemberian informasi obat",
            description: "Murid menjelaskan waktu penggunaan obat",
          },
          {
            category: "Pemberian informasi obat",
            description: "Murid menjelaskan cara penggunaan obat",
          },
          {
            category: "Pemberian informasi obat",
            description:
              "Murid menyampaikan hal-hal yang perlu diperhatikan selama penggunaan obat",
          },
          {
            category: "Pemberian informasi obat",
            description: "Murid memastikan pasien memahami informasi yang diberikan",
          },
          {
            category: "Dokumentasi dan sikap kerja",
            description:
              "Murid mencatat atau mendokumentasikan pelayanan resep yang telah dilakukan",
          },
          {
            category: "Dokumentasi dan sikap kerja",
            description:
              "Murid menunjukkan sikap kerja yang sopan, teliti, dan bertanggung jawab",
          },
        ],
      },
      {
        code: "FARMASI_TP_FARMAKOLOGI",
        title: "Menerapkan pemahaman bentuk sediaan obat dan farmakologi dasar",
        description:
          "Judul resmi Panduan 2026 Hal. 64–65 (indikator awal selaras Hal. 47 — dapat disesuaikan dengan SOP DUDI).",
        assessorRole: "INSTRUCTOR",
        weight: 1,
        sourcePage: "Hal. 47 & 64–65",
        isVerbatim: false,
        defaultFollowUp:
          "Mendapat pendampingan pengenalan golongan obat, stabilitas, dan bentuk sediaan bersama apoteker/instruktur.",
        indicators: [
          {
            category: "Identifikasi sediaan",
            description:
              "Murid mengelompokkan obat berdasarkan bentuk sediaan (padat, semipadat, cair) dengan benar",
          },
          {
            category: "Identifikasi sediaan",
            description:
              "Murid membedakan penandaan golongan obat (bebas, bebas terbatas, keras, narkotika/psikotropika)",
          },
          {
            category: "Penyimpanan obat",
            description:
              "Murid menempatkan obat sesuai kondisi penyimpanan suhu dan cahaya yang dipersyaratkan",
          },
          {
            category: "Penyimpanan obat",
            description:
              "Murid menerapkan penataan alfabetis/farmakologis serta prinsip FEFO/FIFO dengan tepat",
          },
          {
            category: "Farmakologi dasar",
            description:
              "Murid menyebutkan indikasi umum dan rute pemberian obat yang sering diresepkan di unit kerja",
          },
          {
            category: "Farmakologi dasar",
            description:
              "Murid memeriksa tanggal kedaluwarsa dan kondisi fisik sediaan sebelum disalurkan",
          },
        ],
      },
      {
        code: "FARMASI_TP_SWAMEDIKASI",
        title: "Melakukan swamedikasi",
        description:
          "Judul resmi Panduan 2026 Hal. 64–65 (indikator awal selaras Hal. 47 — dapat disesuaikan dengan SOP DUDI).",
        assessorRole: "INSTRUCTOR",
        weight: 1.5,
        sourcePage: "Hal. 47 & 64–65",
        isVerbatim: false,
        defaultFollowUp:
          "Wajib latihan simulasi komunikasi swamedikasi dengan supervisi apoteker sebelum melayani pasien langsung.",
        indicators: [
          {
            category: "Penggalian informasi pasien",
            description:
              "Murid menyapa pasien dengan ramah dan menerapkan etika pelayanan kefarmasian",
          },
          {
            category: "Penggalian informasi pasien",
            description:
              "Murid menggali keluhan utama, durasi gejala, serta riwayat alergi/obat pasien",
          },
          {
            category: "Pemilihan terapi ringan",
            description:
              "Murid merekomendasikan pilihan obat bebas/bebas terbatas sesuai supervisi apoteker",
          },
          {
            category: "Pemilihan terapi ringan",
            description:
              "Murid mengenali gejala yang harus dirujuk ke apoteker atau dokter",
          },
          {
            category: "Edukasi pasien",
            description:
              "Murid menyampaikan dosis, aturan pakai, dan saran non-farmakologis secara jelas",
          },
          {
            category: "Edukasi pasien",
            description:
              "Murid memastikan pasien memahami edukasi dan mencatat layanan swamedikasi",
          },
        ],
      },
      {
        code: "FARMASI_TP_ADMIN",
        title: "Melaksanakan administrasi farmasi",
        description:
          "Judul resmi Panduan 2026 Hal. 64–65 (indikator awal selaras Hal. 47 — dapat disesuaikan dengan SOP DUDI).",
        assessorRole: "INSTRUCTOR",
        weight: 1,
        sourcePage: "Hal. 47 & 64–65",
        isVerbatim: false,
        defaultFollowUp:
          "Mengulang praktik pencatatan kartu stok, pengarsipan faktur/resep, dan input transaksi digital dengan pendampingan.",
        indicators: [
          {
            category: "Logistik & stok",
            description:
              "Murid mencatat mutasi masuk dan keluar obat pada kartu stok secara akurat",
          },
          {
            category: "Logistik & stok",
            description:
              "Murid membantu pemeriksaan stok opname dan melaporkan obat mendekati kedaluwarsa",
          },
          {
            category: "Transaksi digital",
            description:
              "Murid mengoperasikan software kasir atau sistem transaksi farmasi sesuai prosedur",
          },
          {
            category: "Dokumentasi",
            description:
              "Murid memverifikasi kesesuaian fisik barang datang dengan faktur/surat pesanan",
          },
          {
            category: "Dokumentasi",
            description:
              "Murid mengarsipkan resep, faktur, dan dokumen kefarmasian secara rapi dan kronologis",
          },
          {
            category: "Sikap kerja",
            description:
              "Murid menjaga kerahasiaan data pasien dan ketelitian data administrasi",
          },
        ],
      },
      {
        code: "FARMASI_TP_GURU_DISIPLIN",
        title:
          "Menunjukkan sikap disiplin dan menyelesaikan tugas sesuai tenggat waktu selama pelaksanaan PKL.",
        description:
          "Asesmen oleh Guru Pembimbing PKL melalui analisis jurnal atau logbook kegiatan PKL (Verbatim Panduan 2026 Hal. 61).",
        assessorRole: "TEACHER",
        weight: 1,
        sourcePage: "Hal. 61–62",
        isVerbatim: true,
        defaultFollowUp:
          "Murid yang mendapat predikat Belum Kompeten diberikan penguatan karakter dan pembinaan kedisiplinan pengisian logbook.",
        indicators: [
          {
            category: "Kepatuhan jurnal/logbook",
            description:
              "Murid mengisi jurnal atau logbook kegiatan PKL secara rutin sesuai jadwal yang ditentukan",
          },
          {
            category: "Kepatuhan jurnal/logbook",
            description:
              "Murid mengumpulkan jurnal atau logbook PKL tepat waktu kepada guru pembimbing sekolah",
          },
          {
            category: "Kepatuhan jurnal/logbook",
            description:
              "Murid mencatat waktu hadir dan selesai kegiatan PKL secara lengkap dan konsisten pada logbook",
          },
          {
            category: "Penyelesaian tugas",
            description:
              "Murid mencatat penyelesaian tugas atau pekerjaan sesuai target waktu yang diberikan oleh tempat PKL",
          },
          {
            category: "Penyelesaian tugas",
            description:
              "Murid menunjukkan konsistensi pelaksanaan kegiatan PKL melalui catatan aktivitas harian tanpa banyak kekosongan laporan",
          },
          {
            category: "Penyelesaian tugas",
            description:
              "Murid mencatat tindak lanjut atau penyelesaian pekerjaan yang belum selesai pada hari sebelumnya",
          },
          {
            category: "Tanggung jawab & laporan",
            description:
              "Murid menuliskan bentuk tanggung jawab dan tugas yang dikerjakan selama kegiatan PKL berlangsung",
          },
          {
            category: "Tanggung jawab & laporan",
            description:
              "Murid menyusun laporan kegiatan PKL dengan rapi, lengkap, dan sesuai format yang ditentukan",
          },
        ],
      },
      {
        code: "FARMASI_TP_GURU_PRESENTASI",
        title:
          "Menjelaskan alur bisnis dan proses kerja kefarmasian di tempat PKL melalui laporan atau presentasi hasil observasi.",
        description:
          "Asesmen oleh Guru Pembimbing PKL saat murid mempresentasikan kegiatan PKLnya (Verbatim Panduan 2026 Hal. 62–63).",
        assessorRole: "TEACHER",
        weight: 1,
        sourcePage: "Hal. 62–63",
        isVerbatim: true,
        defaultFollowUp:
          "Murid yang mendapat predikat Belum Kompeten wajib memperbaiki bahan paparan dan mengulang presentasi.",
        indicators: [
          {
            category: "Pemahaman alur bisnis",
            description:
              "Mengidentifikasi struktur organisasi dan pembagian tugas di tempat PKL",
          },
          {
            category: "Pemahaman alur bisnis",
            description:
              "Menjelaskan alur pelayanan kefarmasian di apotek mulai dari penerimaan resep hingga penyerahan obat kepada pasien",
          },
          {
            category: "Pemahaman alur bisnis",
            description:
              "Menjelaskan proses administrasi farmasi yang diterapkan di tempat PKL",
          },
          {
            category: "Pemahaman alur bisnis",
            description:
              "Mendeskripsikan alur pengelolaan stok obat dan alat kesehatan di apotek",
          },
          {
            category: "Pemahaman alur bisnis",
            description:
              "Menjelaskan penggunaan aplikasi atau sistem administrasi yang digunakan di tempat PKL",
          },
          {
            category: "Presentasi & refleksi",
            description:
              "Menyajikan hasil observasi mengenai proses kerja kefarmasian secara jelas dan komunikatif",
          },
          {
            category: "Presentasi & refleksi",
            description:
              "Menggunakan data, pengalaman, dan hasil pengamatan selama PKL sebagai bahan laporan atau presentasi",
          },
          {
            category: "Presentasi & refleksi",
            description:
              "Menyimpulkan hasil pembelajaran dan pengalaman kerja selama PKL sebagai bentuk refleksi pembelajaran.",
          },
        ],
      },
    ],
  },

  TSM_2026: {
    id: "TSM_2026",
    category: "TSM",
    shortTitle: "TSM — Panduan Umum (4 TP)",
    dudiSector: "Referensi Verbatim Panduan Umum PKL 2026 (Hal. 90–97)",
    pageRef: "Hal. 90–97",
    label: "Konsentrasi Teknik Sepeda Motor (Panduan Umum 2026 Hal. 90–97)",
    programKeahlian: "Teknik Otomotif",
    concentration: "Teknik Sepeda Motor",
    sourceNote:
      "TP Pemeriksaan & Penggantian Sederhana Komponen Sepeda Motor (19 indikator), TP Disiplin (10 indikator), dan TP Presentasi Alur Bisnis Bengkel (10 indikator) diambil verbatim dari Panduan PKL SMK 2026 Hal. 90–97.",
    objectives: [
      {
        code: "TSM_TP_KOMPONEN",
        title:
          "Melakukan pemeriksaan dan penggantian sederhana komponen sepeda motor",
        description:
          "Asesmen sumatif/observasi oleh Instruktur Dunia Kerja (Verbatim Panduan 2026 Hal. 90–92, 19 indikator).",
        assessorRole: "INSTRUCTOR",
        weight: 2,
        sourcePage: "Hal. 90–93",
        isVerbatim: true,
        defaultFollowUp:
          "Mendapatkan pendampingan intensif dari guru pembimbing PKL dan instruktur dunia kerja, serta wajib mengulangi semua item pekerjaan yang belum dikuasai.",
        indicators: [
          {
            category: "Persiapan dan Alat",
            description:
              "Murid menyiapkan buku pedoman reparasi (service manual) sesuai tipe motor yang dikerjakan.",
          },
          {
            category: "Persiapan dan Alat",
            description:
              "Murid memilih dan menata kunci-kunci (hand tools) serta alat ukur secara lengkap di atas baki/nampan alat (tool tray) sebelum menyentuh motor.",
          },
          {
            category: "Alat Pelindung Diri (APD)",
            description:
              "Murid mengenakan pakaian kerja (wearpack) lengkap, kancing rapi, dan menggunakan sepatu standar bengkel/safety.",
          },
          {
            category: "Keselamatan dan Kesehatan Kerja (K3)",
            description:
              "Murid memasang fender cover/pelindung bodi motor untuk mencegah goresan pada area kerja.",
          },
          {
            category: "Keselamatan dan Kesehatan Kerja (K3)",
            description:
              "Murid menyiapkan majun (kain lap) dan wadah penampung limbah (baki oli/aki) untuk memastikan tidak ada cairan yang menetes ke lantai bengkel.",
          },
          {
            category: "Perawatan Oli",
            description:
              "Membuka baut drain oli menggunakan kunci ring/shock yang tepat (bukan kunci pas) tanpa membuat sudut baut cacat.",
          },
          {
            category: "Perawatan Oli",
            description:
              "Mengukur volume oli baru menggunakan gelas ukur sesuai kapasitas mesin dan memeriksa tinggi permukaan oli lewat dipstick.",
          },
          {
            category: "Perawatan Filter Udara",
            description:
              "Mengidentifikasi jenis filter (kering/viscous) dengan benar dan memperlakukan pembersihan sesuai tipenya (tidak menyemprot filter tipe viscous dengan kompresor).",
          },
          {
            category: "Perawatan Busi",
            description:
              "Membuka busi tanpa memaksakan saat mesin terlalu panas dan mengukur celah (gap) busi menggunakan feeler gauge sesuai standar spesifikasi (0,6 - 0,7 mm).",
          },
          {
            category: "Perawatan Busi",
            description:
              "Memasang busi kembali dengan memutar menggunakan tangan terlebih dahulu sebelum dikencangkan dengan kunci busi (mencegah ulir selek).",
          },
          {
            category: "Perawatan Baterai",
            description:
              "Melepas kabel baterai dengan urutan yang benar (kutub negatif [-] terlebih dahulu) untuk menghindari korsleting sasis.",
          },
          {
            category: "Perawatan Baterai",
            description:
              "Mengukur tegangan statis baterai dan tegangan pengisian pada mesin hidup (3.000 RPM) menggunakan multimeter secara presisi.",
          },
          {
            category: "Perawatan Rantai Roda",
            description:
              "Mengukur dan menyetel jarak bebas rantai roda di titik paling tegang hingga masuk rentang standar (25 – 35 mm).",
          },
          {
            category: "Perawatan Rantai Roda",
            description:
              "Memastikan kelurusan (alignment) roda belakang dengan menyamakan garis indikator lengan ayun sisi kiri dan kanan secara presisi.",
          },
          {
            category: "Perawatan Sistem Pengereman",
            description:
              "Memeriksa ketebalan kampas rem sesuai dengan batas indikator keausan (wear indicator groove).",
          },
          {
            category: "Perawatan Sistem Pengereman",
            description:
              "Melakukan proses pengisian minyak rem dan bleeding udara palsu pada rem hidrolik hingga tuas rem terasa padat/tidak gembos.",
          },
          {
            category: "Sikap Kerja",
            description:
              "Grooming dan Kebersihan: Murid membersihkan kembali area kerja dari ceceran oli/cairan dan menyeka unit motor pelanggan yang terkena noda tangan sebelum diserahkan.",
          },
          {
            category: "Sikap Kerja",
            description:
              "Manajemen Alat: Murid membersihkan seluruh alat ukur dan kunci yang telah digunakan, lalu mengembalikannya ke tempat semula (tools management).",
          },
          {
            category: "Sikap Kerja",
            description:
              "Kemampuan Komunikasi: Murid mampu menjelaskan hasil pemeriksaan dan memberikan rekomendasi teknis secara sopan seolah-olah kepada pelanggan/instruktur dunia kerja.",
          },
        ],
      },
      {
        code: "TSM_TP_BENGKEL",
        title: "Melakukan pengelolaan bengkel sepeda motor",
        description:
          "Judul resmi Panduan 2026 Hal. 98 & 103 (indikator awal — dapat disesuaikan dengan job task bengkel mitra).",
        assessorRole: "INSTRUCTOR",
        weight: 1,
        sourcePage: "Hal. 98 & 103",
        isVerbatim: false,
        defaultFollowUp:
          "Mendapatkan pembimbingan penerapan 5R, pencatatan work order, dan pengelolaan suku cadang bengkel.",
        indicators: [
          {
            category: "Penerimaan & administrasi",
            description:
              "Murid mencatat keluhan awal pelanggan dan data unit pada perintah kerja bengkel (PKB/work order)",
          },
          {
            category: "Penerimaan & administrasi",
            description:
              "Murid membantu pencatatan permintaan dan pemakaian suku cadang dengan benar",
          },
          {
            category: "5R & K3 bengkel",
            description:
              "Murid menerapkan budaya kerja 5R (Ringkas, Rapi, Resik, Rawat, Rajin) di area stall kerja",
          },
          {
            category: "5R & K3 bengkel",
            description:
              "Murid memilah limbah B3 bengkel (oli bekas, aki, majun terkontaminasi) ke wadah khusus",
          },
          {
            category: "Layanan pelanggan",
            description:
              "Murid menjaga etika komunikasi dan penampilan kerja sesuai standar bengkel",
          },
        ],
      },
      {
        code: "TSM_TP_GURU_DISIPLIN",
        title:
          "Menunjukkan sikap disiplin dan menyelesaikan tugas tepat waktu selama pelaksanaan PKL.",
        description:
          "Asesmen oleh Guru Pembimbing PKL (Verbatim Panduan 2026 Hal. 94–95, 10 indikator).",
        assessorRole: "TEACHER",
        weight: 1,
        sourcePage: "Hal. 94–95",
        isVerbatim: true,
        defaultFollowUp:
          "Murid yang mendapat nilai di bawah batas ketuntasan akan diberikan penguatan karakter.",
        indicators: [
          {
            category: "Kedisiplinan & kehadiran",
            description:
              "Murid hadir tepat waktu sesuai jadwal kerja yang ditetapkan oleh tempat PKL.",
          },
          {
            category: "Kedisiplinan & kehadiran",
            description:
              "Murid mematuhi tata tertib, aturan kerja, dan ketentuan berpakaian di tempat PKL.",
          },
          {
            category: "Kedisiplinan & kehadiran",
            description:
              "Murid mengisi jurnal kegiatan harian atau log book kegiatan secara rutin dan tepat waktu.",
          },
          {
            category: "Penyelesaian pekerjaan",
            description:
              "Murid dapat menyelesaikan perawatan dan perbaikan sepeda motor sesuai instruksi instruktur dunia kerja.",
          },
          {
            category: "Penyelesaian pekerjaan",
            description:
              "Murid dapat menyelesaikan pekerjaan yang diberikan sesuai target dan tenggat waktu yang ditentukan.",
          },
          {
            category: "Penyelesaian pekerjaan",
            description:
              "Murid dapat menggunakan waktu kerja secara efektif dan bertanggung jawab selama pelaksanaan PKL.",
          },
          {
            category: "Kemandirian & komitmen",
            description:
              "Murid dapat menunjukkan kesiapan kerja sebelum memulai kegiatan perawatan dan perbaikan sepeda motor.",
          },
          {
            category: "Kemandirian & komitmen",
            description:
              "Murid dapat menjaga konsistensi kehadiran, ketepatan waktu, dan tanggung jawab selama PKL berlangsung.",
          },
          {
            category: "Kemandirian & komitmen",
            description:
              "Murid dapat melaksanakan tugas tanpa harus selalu diingatkan oleh instruktur dunia kerja.",
          },
          {
            category: "Kemandirian & komitmen",
            description:
              "Murid dapat menunjukkan komitmen dalam menyelesaikan pekerjaan hingga tuntas sesuai prosedur kerja di bengkel tempat PKL.",
          },
        ],
      },
      {
        code: "TSM_TP_GURU_PRESENTASI",
        title:
          "Menjelaskan alur bisnis dan proses kerja perawatan dan perbaikan sepeda motor di tempat PKL melalui laporan atau presentasi hasil observasi.",
        description:
          "Asesmen oleh Guru Pembimbing PKL (Verbatim Panduan 2026 Hal. 96–97, 10 indikator).",
        assessorRole: "TEACHER",
        weight: 1,
        sourcePage: "Hal. 96–97",
        isVerbatim: true,
        defaultFollowUp:
          "Murid yang mendapat nilai di bawah batas ketuntasan akan diberikan penugasan untuk mengulang presentasi.",
        indicators: [
          {
            category: "Pemahaman alur bisnis bengkel",
            description:
              "Mengidentifikasi struktur organisasi dan pembagian tugas di tempat PKL.",
          },
          {
            category: "Pemahaman alur bisnis bengkel",
            description:
              "Menjelaskan alur pelayanan bengkel sepeda motor mulai dari penerimaan pelanggan hingga penyerahan kembali sepeda motor kepada pelanggan.",
          },
          {
            category: "Pemahaman alur bisnis bengkel",
            description:
              "Menjelaskan proses perawatan dan perbaikan sepeda motor yang dilaksanakan di tempat PKL.",
          },
          {
            category: "Pemahaman alur bisnis bengkel",
            description:
              "Mendeskripsikan alur pengelolaan bengkel di tempat PKL.",
          },
          {
            category: "Pemahaman alur bisnis bengkel",
            description:
              "Menjelaskan alur penanganan keluhan pelanggan (customer complain) di bengkel tempat PKL.",
          },
          {
            category: "Laporan & presentasi",
            description:
              "Menyusun laporan hasil observasi sesuai format yang ditentukan secara lengkap.",
          },
          {
            category: "Laporan & presentasi",
            description:
              "Menyajikan hasil observasi mengenai proses kerja perawatan dan perbaikan sepeda motor secara jelas dan komunikatif.",
          },
          {
            category: "Laporan & presentasi",
            description:
              "Menggunakan data, pengalaman, dan hasil pengamatan selama PKL sebagai bahan laporan atau presentasi.",
          },
          {
            category: "Laporan & presentasi",
            description:
              "Menunjukkan kemampuan menjawab pertanyaan terkait proses kerja dan alur bisnis perawatan dan perbaikan sepeda motor di tempat PKL.",
          },
          {
            category: "Laporan & presentasi",
            description:
              "Menyimpulkan hasil pembelajaran dan pengalaman kerja selama PKL sebagai bentuk refleksi pembelajaran.",
          },
        ],
      },
    ],
  },
};

export const PRESET_LIST = Object.values(RUBRIC_PRESETS);
