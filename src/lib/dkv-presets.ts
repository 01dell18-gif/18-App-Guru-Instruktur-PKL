import type { PresetLearningObjective, RubricPreset } from "./presets";

export const DKV_PROGRAM = "Desain Komunikasi Visual";
export const DKV_CONCENTRATION = "Desain Komunikasi Visual";

/**
 * Canonical 2 Teacher TPs for DKV (Verbatim PDF Hal. 33–34, total 8 official indicators).
 * Identical titles across all DKV presets allow automatic deduplication when loading
 * presets for multiple DKV DUDI partners (including TRS rotations).
 * Combined weight = 1.5 + 1.5 = 3.0 (30%).
 */
function buildDkvTeacherObjectives(prefix: string): PresetLearningObjective[] {
  return [
    {
      code: `${prefix}_GURU1`,
      title:
        "Menunjukkan tanggung jawab dan konsistensi kerja melalui penyelesaian tugas PKL, dokumentasi pekerjaan, dan pelaporan perkembangan kepada guru pembimbing.",
      description:
        "Asesmen oleh Guru Pembimbing PKL melalui pemeriksaan logbook harian, monitoring berkala, laporan, dan portofolio karya (Verbatim Panduan DKV 2026 Hal. 33 No. 1–5).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 33–34",
      isVerbatim: false,
      defaultFollowUp:
        "Diberikan penguatan karakter, pembimbingan intensif dalam penyelesaian jurnal harian/logbook serta dokumentasi laporan dan portofolio oleh guru pembimbing PKL.",
      indicators: [
        {
          category: "Jurnal & Dokumentasi",
          description:
            "Mengisi jurnal/logbook kegiatan harian PKL serta mendokumentasikan tahapan pekerjaan desain secara rutin, jujur, dan lengkap (dengan tetap mematuhi ketentuan NDA tempat PKL).",
        },
        {
          category: "Monitoring & Pelaporan",
          description:
            "Melaporkan perkembangan kegiatan, penugasan proyek, dan kendala di lapangan kepada guru pembimbing secara berkala sesuai jadwal monitoring.",
        },
        {
          category: "Kemandirian & Inisiatif",
          description:
            "Menunjukkan inisiatif dan kemandirian dalam mencari solusi atas kendala teknis perangkat lunak maupun pencarian referensi artistik sebelum meminta bantuan.",
        },
        {
          category: "Disiplin & Etika Kerja",
          description:
            "Mematuhi seluruh tata tertib tempat PKL (jam kerja, kerapian berpakaian, etika komunikasi, K3LH) dan menjaga nama baik sekolah di dunia kerja.",
        },
        {
          category: "Ketepatan Tenggat",
          description:
            "Menyelesaikan seluruh penugasan proyek dari instruktur DUDI serta unggahan jurnal/tugas sekolah tepat waktu sesuai tenggat yang disepakati.",
        },
        {
          category: "Kolaborasi & Umpan Balik",
          description:
            "Menerima masukan revisi desain dari instruktur DUDI maupun guru pembimbing secara terbuka, santun, dan segera menindaklanjuti perbaikannya.",
        },
        {
          category: "Validasi Logbook & Bukti",
          description:
            "Melampirkan bukti kerja terverifikasi (tautan berkas/foto progres sesuai izin DUDI) dan memperoleh paraf/konfirmasi berkala instruktur pada catatan kegiatan PKL.",
        },
        {
          category: "Laporan & Portofolio",
          description:
            "Menyelesaikan laporan PKL dan menyusun portofolio karya desain yang dikerjakan selama PKL sebagai bahan laporan tertulis maupun presentasi ujian akhir PKL.",
        },
      ],
    },
    {
      code: `${prefix}_GURU2`,
      title:
        "Menjelaskan alur bisnis dunia kerja dan proses kerja Desain Komunikasi Visual pada bidang kerjanya di tempat PKL melalui laporan atau presentasi hasil observasi.",
      description:
        "Asesmen oleh Guru Pembimbing PKL saat presentasi observasi alur bisnis, kewirausahaan kreatif, dan refleksi akhir (Diperluas 8 indikator dari Panduan DKV 2026 Hal. 33–34).",
      assessorRole: "TEACHER",
      weight: 1.5,
      sourcePage: "Hal. 33–34",
      isVerbatim: false,
      defaultFollowUp:
        "Wajib melengkapi bahan laporan/paparan observasi alur bisnis industri serta analisis peluang wirausaha DKV dan mengulang presentasi bersama guru pembimbing.",
      indicators: [
        {
          category: "Alur Bisnis & Workflow",
          description:
            "Menjelaskan secara runtut alur bisnis dan proses kerja (workflow) pada divisi Desain Komunikasi Visual di tempat PKL mulai dari penerimaan design brief klien, riset & konsep, asistensi revisi, hingga serah terima Final Artwork (FA) / produksi cetak.",
        },
        {
          category: "Struktur Tim & Peran",
          description:
            "Memetakan struktur organisasi, pembagian peran tim kreatif/produksi, serta mekanisme koordinasi antar-divisi di tempat PKL.",
        },
        {
          category: "Standar Mutu & SOP",
          description:
            "Menjelaskan standar operasional prosedur (SOP), kontrol kualitas (QC), serta standar keselamatan kerja (K3LH) yang berlaku di DUDI tempat PKL.",
        },
        {
          category: "Pemanfaatan Teknologi",
          description:
            "Menguraikan perangkat keras, perangkat lunak industri, dan sistem manajemen aset/proyek digital yang digunakan selama PKL.",
        },
        {
          category: "Kewirausahaan DKV",
          description:
            "Mengidentifikasi peluang usaha (wirausaha) di bidang Desain Komunikasi Visual (seperti jasa desain lepas/freelance, branding & kemasan UMKM, percetakan kreatif, fotografi produk, atau kontributor microstock) dengan alasan logis dan mempresentasikan ide usaha tersebut dengan komunikasi yang jelas.",
        },
        {
          category: "Sistematika Laporan",
          description:
            "Menyusun naskah laporan observasi dan salindia presentasi akhir secara runtut, sesuai kaidah penulisan ilmiah populer SMK, bebas plagiarisme, dan tepat waktu.",
        },
        {
          category: "Komunikasi & Tanya Jawab",
          description:
            "Mempresentasikan hasil observasi dengan komunikasi lisan yang percaya diri, santun, serta mampu menjawab pertanyaan evaluasi guru pembimbing berbasis fakta lapangan.",
        },
        {
          category: "Refleksi Pembelajaran",
          description:
            "Menyimpulkan hasil pembelajaran, peningkatan keterampilan teknis (hard skills), dan kematangan sikap kerja (soft skills) selama PKL sebagai bentuk refleksi pembelajaran yang utuh.",
        },
      ],
    },
  ];
}

export type DkvPresetId =
  | "DKV_FOTO_VIDEO_2026"
  | "DKV_PERCETAKAN_2026"
  | "DKV_PERHOTELAN_2026"
  | "DKV_AGENSI_2026"
  | "DKV_VERBATIM_2026";

export const DKV_PRESETS: Record<DkvPresetId, RubricPreset> = {
  DKV_FOTO_VIDEO_2026: {
    id: "DKV_FOTO_VIDEO_2026",
    category: "DKV",
    shortTitle: "DKV — Fotografi & Videografi",
    dudiSector: "Studio Foto Komersial, Production House & Rumah Media (4 TP)",
    pageRef: "Hal. 1, 10–15, 33–34",
    label:
      "DKV Bidang Fotografi & Videografi — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: DKV_PROGRAM,
    concentration: DKV_CONCENTRATION,
    sourceNote:
      "Total 4 TP pas bobot 70% : 30%: 2 TP Instruktur DUDI (bobot 3,5 × 2 = 7,0; masing-masing 10 indikator padat) diturunkan dari Bidang 5 (Commercial Photographer & Retoucher, Hal. 10–11), Bidang 6 (Videographer & Video Editor, Hal. 12–13), dan Bidang 7 (Motion Graphic, Hal. 14–15), plus 2 TP Guru Pembimbing verbatim (bobot 1,5 × 2 = 3,0, Hal. 33–34) yang otomatis ter-deduplikasi lintas DUDI DKV.",
    objectives: [
      {
        code: "DKV_FV_TP1",
        title:
          "Melaksanakan pemotretan komersial, penataan artistik/tata cahaya studio, serta olah foto digital (retouching) siap publikasi sesuai brief dan K3 kelistrikan.",
        description:
          "Adaptasi resmi Bidang 5: Commercial Photographer & Digital Retoucher (Panduan ATP DKV 2026 Hal. 10–11). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 10–11",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan one-on-one penataan lighting studio, pengaturan segitiga eksposur, alur retouching non-destruktif, serta pengecekan K3 kelistrikan lalu ulang pemotretan dan olah foto objek dasar.",
        indicators: [
          {
            category: "Praproduksi Foto",
            description:
              "Menganalisis brief pemotretan komersial serta menyiapkan moodboard dan shot list sebelum sesi foto dimulai.",
          },
          {
            category: "Artistik & Lighting",
            description:
              "Menata properti (product/food/subject styling) dan latar belakang secara rapi sesuai konsep visual klien.",
          },
          {
            category: "Artistik & Lighting",
            description:
              "Memasang dan mengarahkan tata cahaya studio (one/two/three-point lighting, softbox, reflector, diffuser) dengan tepat dan aman.",
          },
          {
            category: "Eksekusi Pemotretan",
            description:
              "Mengatur segitiga eksposur (aperture, shutter speed, ISO) serta white balance sesuai kondisi cahaya.",
          },
          {
            category: "Eksekusi Pemotretan",
            description:
              "Menerapkan komposisi framing, sudut pandang, dan ketajaman fokus yang presisi pada objek utama.",
          },
          {
            category: "Kurasi & Arsip RAW",
            description:
              "Melakukan review tethered/pemilihan foto terbaik (culling) serta mencadangkan file RAW dengan struktur folder dan penamaan rapi.",
          },
          {
            category: "Olah Foto Digital",
            description:
              "Melakukan koreksi pencahayaan, kontras, dan warna (color correction) secara konsisten sesuai karakter merek/klien.",
          },
          {
            category: "Olah Foto Digital",
            description:
              "Melakukan retouching/digital imaging secara non-destruktif (layer/masking bersih, bebas artefak, proporsi natural).",
          },
          {
            category: "Ekspor & Serah Terima",
            description:
              "Mengekspor file foto akhir dalam format, resolusi, dan profil warna (CMYK/sRGB) yang tepat sesuai kebutuhan cetak/digital.",
          },
          {
            category: "K3 Studio & Sikap Kerja",
            description:
              "Mematuhi K3 kelistrikan studio, merapikan kembali perangkat kamera/lensa/lampu, serta berkomunikasi santun dengan tim dan klien.",
          },
          {
            category: "Backup & Aset RAW",
            description:
              "Melakukan pencadangan (backup) file RAW dan hasil olah digital ke penyimpanan studio dengan struktur folder, penamaan file, dan metadata yang tertib.",
          },
          {
            category: "QC & Serah Terima",
            description:
              "Melaksanakan inspeksi ketajaman, akurasi warna, resolusi ekspor (cetak/web), serta menyerahkan hasil final kepada tim/klien sesuai tenggat waktu.",
          },
        ],
      },
      {
        code: "DKV_FV_TP2",
        title:
          "Melaksanakan perekaman video dan audio komersial serta penyuntingan video, color grading, audio mixing, dan grafis bumper siap tayang.",
        description:
          "Adaptasi resmi Bidang 6 & 7: Videographer, Video Editor & Motion Graphic dasar (Panduan ATP DKV 2026 Hal. 12–15). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 12–15",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan teknik pengambilan gambar stabil, monitoring audio lapangan, serta ritme editing/color grading dasar hingga video memenuhi standar tayang studio.",
        indicators: [
          {
            category: "Praproduksi Video",
            description:
              "Memahami naskah, storyboard, dan shot list serta memeriksa kesiapan baterai, kartu memori, dan lensa sebelum shooting.",
          },
          {
            category: "Setup Kamera & Cahaya",
            description:
              "Mengatur resolusi, frame rate (fps), shutter speed, white balance, stabilizer/tripod, dan pencahayaan video dengan tepat.",
          },
          {
            category: "Perekaman Audio",
            description:
              "Memasang mikrofon (clip-on/shotgun/recorder) dan memantau level audio agar dialog/suara terekam jernih tanpa distorsi.",
          },
          {
            category: "Sinematografi",
            description:
              "Merekam variasi ukuran shot, framing, dan pergerakan kamera (pan/tilt/tracking) secara stabil sesuai standar sinematografi.",
          },
          {
            category: "Manajemen Footage",
            description:
              "Mencadangkan (backup), mengelompokkan, dan menamai klip video/audio secara sistematis di timeline dan folder proyek.",
          },
          {
            category: "Offline & Online Editing",
            description:
              "Menyusun alur cerita (rough cut hingga fine cut) dengan ritme pemotongan (pacing), transisi, dan kontinuitas yang rapi.",
          },
          {
            category: "Color Grading",
            description:
              "Melakukan koreksi warna dan penyamaan tone antar-shot (color matching & grading) agar tampilan visual konsisten.",
          },
          {
            category: "Audio Mixing",
            description:
              "Menyeimbangkan volume dialog, musik latar bebas hak cipta (BGM), dan efek suara (SFX) serta meredam noise ringan.",
          },
          {
            category: "Grafis & Bumper",
            description:
              "Menambahkan judul, teks/subtitle bebas typo, lower-third, atau motion bumper/logo sesuai identitas visual klien.",
          },
          {
            category: "Ekspor & Kolaborasi",
            description:
              "Merender video sesuai spesifikasi rasio/codec platform (16:9 / 9:16), tepat tenggat, serta merespons revisi dengan profesional.",
          },
          {
            category: "Backup Footage & Project",
            description:
              "Mengelola proxy media dan mencadangkan (backup) project editing beserta seluruh footage mentah ke NAS/penyimpanan studio secara rapi.",
          },
          {
            category: "QC Audio-Visual & Etika",
            description:
              "Melakukan pengecekan sinkronisasi audio, kelayakan level suara (LUFS), bebas glitch visual, serta mematuhi K3 lapangan dan kerahasiaan rekaman klien.",
          },
        ],
      },
      ...buildDkvTeacherObjectives("DKV_FV"),
    ],
  },

  DKV_PERCETAKAN_2026: {
    id: "DKV_PERCETAKAN_2026",
    category: "DKV",
    shortTitle: "DKV — Percetakan & Kemasan",
    dudiSector: "Percetakan, Digital Printing & Industri Kemasan (4 TP)",
    pageRef: "Hal. 1, 6–7, 26–34",
    label:
      "DKV Bidang Percetakan & Kemasan — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: DKV_PROGRAM,
    concentration: DKV_CONCENTRATION,
    sourceNote:
      "Total 4 TP pas bobot 70% : 30%: 2 TP Instruktur DUDI (bobot 3,5 × 2 = 7,0; masing-masing 10 indikator padat) diturunkan dari Bidang 3 (Packaging & Print Production / Pre-press, Hal. 1, 6–7 & 26–31), plus 2 TP Guru Pembimbing verbatim (bobot 1,5 × 2 = 3,0, Hal. 33–34) yang otomatis ter-deduplikasi lintas DUDI DKV.",
    objectives: [
      {
        code: "DKV_PC_TP1",
        title:
          "Merancang tata letak media cetak komersial/promosi serta struktur pola kemasan (dieline) dan grafis label sesuai brief, prinsip DKV, dan regulasi produk.",
        description:
          "Adaptasi resmi Kategori 2 & Bidang 3: Print Layout & Packaging Designer (Panduan ATP DKV 2026 Hal. 1, 6–7 & 31). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 1, 6–7",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan penataan grid/tipografi media cetak, pengukuran ulang pola dieline kemasan, dan pembuatan dummy fisik hingga proporsi lipatan akurat.",
        indicators: [
          {
            category: "Analisis Brief & Bahan",
            description:
              "Mengidentifikasi ukuran jadi, jenis bahan/kertas, metode cetak, dan kebutuhan klien dari design brief/SPK secara akurat.",
          },
          {
            category: "Tata Letak & Grid",
            description:
              "Merancang layout media cetak promosi (brosur, katalog, poster, banner, POSM) di atas grid system yang seimbang dan rapi.",
          },
          {
            category: "Tipografi & Ketelitian Teks",
            description:
              "Menata tipografi secara komunikatif, mudah dibaca pada ukuran cetak aktual, serta bebas salah ketik (typo).",
          },
          {
            category: "Hierarki & Warna",
            description:
              "Menerapkan hierarki visual yang jelas dan kombinasi warna harmonis sesuai identitas merek serta target pasar.",
          },
          {
            category: "Pengolahan Aset",
            description:
              "Mengolah foto/ilustrasi/vektor dengan rapi (clipping bersih, tidak distorsi/stretched, dan rasio proporsional).",
          },
          {
            category: "Struktur Kemasan",
            description:
              "Merancang pola potong/lipat kemasan (dieline/keyline: cut, crease, area lem) dengan ukuran milimeter yang presisi.",
          },
          {
            category: "Grafis Label & Regulasi",
            description:
              "Menempatkan elemen wajib label produk (nama produk, komposisi, netto, tanggal kedaluwarsa, izin/halal, barcode) dengan tepat.",
          },
          {
            category: "Purwarupa (Dummy)",
            description:
              "Membuat purwarupa fisik/dummy kemasan atau mockup cetak untuk menguji posisi teks, arah lipatan, dan keterbacaan.",
          },
          {
            category: "Kepatuhan HKI",
            description:
              "Menggunakan font, vektor, dan foto berlisensi resmi studio/klien serta menjaga kerahasiaan desain (NDA).",
          },
          {
            category: "Asistensi & Revisi",
            description:
              "Mencatat masukan instruktur/klien dengan teliti dan mengeksekusi revisi desain secara sigap tanpa mengulang kesalahan.",
          },
          {
            category: "Checklist Teknis File",
            description:
              "Memastikan seluruh font telah di-create outline/embed, link gambar beresolusi tinggi (≥300 DPI CMYK), serta batas aman potong (bleed/trim margin) terpenuhi.",
          },
          {
            category: "Pengarsipan Master Desain",
            description:
              "Menyimpan berkas kerja master desain dan file ekspor sesuai penamaan kode pesanan kerja (SPK) percetakan secara terstruktur.",
          },
        ],
      },
      {
        code: "DKV_PC_TP2",
        title:
          "Menyiapkan dokumen Final Artwork (FA) pracetak (pre-press) siap produksi, melaksanakan proofing warna, pendampingan cetak, QC mutu, dan finishing sesuai K3LH.",
        description:
          "Adaptasi resmi Bidang 3: Pre-press & Print Production (Panduan ATP DKV 2026 Hal. 1, 6–7 & 26–31). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 6–7 & 26–31",
        isVerbatim: false,
        defaultFollowUp:
          "Latihan terbimbing checklist pre-press (CMYK, bleed, outlines, PDF/X) dan uji proofing cetak ulang hingga lulus kontrol mutu operator produksi.",
        indicators: [
          {
            category: "Warna & Resolusi",
            description:
              "Mengonversi seluruh elemen warna ke mode cetak CMYK/spot color (Pantone) dan memastikan gambar raster minimal 300 dpi (atau sesuai skala large format).",
          },
          {
            category: "Bleed & Tanda Cetak",
            description:
              "Mengatur bleed, margin aman (safety margin), crop marks, fold marks, serta separation layer khusus dieline/spot UV bila ada.",
          },
          {
            category: "Font & Linked Files",
            description:
              "Mengonversi teks ke kurva (create outlines) dan meng-embed/package seluruh tautan gambar sebelum ekspor FA.",
          },
          {
            category: "Preflight & Overprint",
            description:
              "Memeriksa overprint, rich black, ketebalan garis minimal (hairline), dan menjalankan preflight tanpa error teknis.",
          },
          {
            category: "Output PDF/X & Arsip",
            description:
              "Mengekspor file siap cetak (PDF/X atau format RIP mesin) dan menyimpan file master dengan penamaan/versioning sesuai POS.",
          },
          {
            category: "Proofing Warna",
            description:
              "Melaksanakan cetak uji (digital proof/test print) dan membandingkan akurasi warna serta ukuran bersama instruktur.",
          },
          {
            category: "Pendampingan Cetak",
            description:
              "Membantu pengaturan imposisi/antrean cetak digital, large format, atau merchandise (mug/kaos/stiker/PIN) sesuai SOP mesin.",
          },
          {
            category: "Kontrol Mutu (QC)",
            description:
              "Memeriksa hasil cetak terhadap cacat produksi (banding, warna meleset, tinta kotor, miss-register, ukuran potong).",
          },
          {
            category: "Finishing Cetak",
            description:
              "Melaksanakan atau mendampingi proses finishing (laminasi, potong guillotine/kiss-cut, lipat, jilid, atau lem kemasan) secara rapi.",
          },
          {
            category: "K3LH & Disiplin",
            description:
              "Mematuhi K3LH area mesin cetak/pemotong dan tinta, menjaga kebersihan meja kerja, serta menyelesaikan pesanan tepat waktu.",
          },
          {
            category: "Dokumentasi SPK & Reject",
            description:
              "Mencatat jumlah cetakan jadi (good output), hasil uji warna, serta penyebab produk cacat (waste/reject) pada lembar kerja produksi/SPK.",
          },
          {
            category: "Pengemasan & Serah Terima",
            description:
              "Mengemas hasil cetakan/finishing secara rapi, aman dari tekukan atau kelembapan, serta melakukan serah terima kepada bagian pengiriman/pelanggan.",
          },
        ],
      },
      ...buildDkvTeacherObjectives("DKV_PC"),
    ],
  },

  DKV_PERHOTELAN_2026: {
    id: "DKV_PERHOTELAN_2026",
    category: "DKV",
    shortTitle: "DKV — Perhotelan (In-House)",
    dudiSector: "Departemen Kreatif / Marcomm Perhotelan (4 TP)",
    pageRef: "Hal. 2, 4–5, 10–13, 33–34",
    label:
      "DKV Bidang Perhotelan / In-House Marcomm — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: DKV_PROGRAM,
    concentration: DKV_CONCENTRATION,
    sourceNote:
      "Total 4 TP pas bobot 70% : 30%: 2 TP Instruktur DUDI (bobot 3,5 × 2 = 7,0; masing-masing 10 indikator padat) diturunkan dari Kategori 4 (In-House Perhotelan, Hal. 2), Bidang 2 (Social Media, Hal. 4–5), dan Bidang 5–6 (Dokumentasi Foto/Video, Hal. 10–13), plus 2 TP Guru Pembimbing verbatim (bobot 1,5 × 2 = 3,0, Hal. 33–34) yang otomatis ter-deduplikasi lintas DUDI DKV.",
    objectives: [
      {
        code: "DKV_HT_TP1",
        title:
          "Merancang media grafis internal (collateral hotel & F&B), konten visual media sosial, serta materi visual event dan penanda ruang (signage) sesuai brand guidelines hotel.",
        description:
          "Adaptasi resmi Kategori 4 (In-House Graphic Designer, Social Media Creator & Event Visual Designer Perhotelan — Hal. 2, 4–5 & 31). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 2–5 & 31",
        isVerbatim: false,
        defaultFollowUp:
          "Review konsistensi brand guidelines hotel, perbaikan tipografi/ketelitian teks promo dwibahasa, serta uji rasio konten cetak dan media sosial sebelum dipublikasikan.",
        indicators: [
          {
            category: "Brief & Brand Guidelines",
            description:
              "Menganalisis brief departemen Marcomm/F&B dan menerapkan panduan merek hotel (logo, palet warna, tipografi, tone visual) secara konsisten.",
          },
          {
            category: "Collateral Hotel & F&B",
            description:
              "Merancang materi cetak internal & promo (buku menu, tent card, voucher, brosur, keycard, hanger pintu) yang estetis dan fungsional.",
          },
          {
            category: "Visual Event & Signage",
            description:
              "Merancang media visual acara/pameran dan penanda ruang hotel (backdrop, standing banner, welcoming screen TV, signage arah) yang jelas terbaca.",
          },
          {
            category: "Perencanaan Konten",
            description:
              "Menyusun konsep visual konten media sosial selaras dengan editorial plan, promo musiman (room/F&B/wedding/MICE), dan karakter audiens tamu.",
          },
          {
            category: "Produksi Konten Digital",
            description:
              "Memproduksi aset konten digital multi-format (feed, carousel, story, reels cover, banner OTA/web) dengan komposisi menarik.",
          },
          {
            category: "Tipografi & Copy Promo",
            description:
              "Menata hierarki informasi penting (harga, tanggal, syarat, CTA, kontak) serta memeriksa ejaan bahasa Indonesia/Inggris hingga bebas typo.",
          },
          {
            category: "Pengolahan Aset & HKI",
            description:
              "Mengolah foto/vektor dengan rapi dan hanya menggunakan font, stok foto, serta elemen grafis berlisensi legal hotel.",
          },
          {
            category: "Kesiapan Cetak & Digital",
            description:
              "Menyiapkan file ekspor sesuai kebutuhan: CMYK/bleed/PDF cetak untuk vendor percetakan dan sRGB/rasio presisi untuk layar digital.",
          },
          {
            category: "Pengarsipan Aset",
            description:
              "Menyimpan file kerja, template, dan revisi dengan struktur folder serta penamaan sistematis sesuai POS departemen Marcomm.",
          },
          {
            category: "Ketepatan Jadwal & Revisi",
            description:
              "Menyelesaikan materi promosi tepat waktu sebelum jadwal event/posting dan mengeksekusi arahan revisi atasan dengan sigap.",
          },
          {
            category: "Koordinasi Departemen Hotel",
            description:
              "Berkomunikasi santun lintas departemen (Marketing/PR, F&B, Housekeeping, Front Office) saat mengumpulkan informasi promo maupun konfirmasi approval desain.",
          },
          {
            category: "Arsip Aset Brand Hotel",
            description:
              "Mengelola pengarsipan template collateral, font resmi, dan foto promo di drive internal Marcomm sesuai standar kerahasiaan hotel.",
          },
        ],
      },
      {
        code: "DKV_HT_TP2",
        title:
          "Melaksanakan dokumentasi fotografi dan videografi fasilitas, kuliner F&B, serta acara (PR/event) hotel beserta olah digital siap publikasi dengan etika hospitality.",
        description:
          "Adaptasi resmi Kategori 4 (Staf Dokumentasi Visual Acara/PR Perhotelan) & Bidang 5–6 (Hal. 2, 10–13 & 31). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 2 & 10–13",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan teknik pemotretan interior/kuliner, editing highlight event singkat, serta penguatan etika hospitality dan privasi tamu saat liputan di area hotel.",
        indicators: [
          {
            category: "Koordinasi Liputan",
            description:
              "Mempelajari rundown acara/daftar objek liputan serta berkoordinasi santun dengan departemen terkait (FO, F&B, Housekeeping, Banquet).",
          },
          {
            category: "Foto Fasilitas & Interior",
            description:
              "Memotret kamar, lobi, kolam, atau ruang meeting dengan garis vertikal rapi, komposisi luas, dan pencahayaan seimbang.",
          },
          {
            category: "Foto Kuliner (F&B)",
            description:
              "Memotret hidangan dan minuman hotel dengan penataan sederhana (food styling), sudut tepat, warna menggugah, dan fokus tajam.",
          },
          {
            category: "Foto Acara / PR Event",
            description:
              "Mengabadikan momen kunci acara (wedding, banquet, CSR, VIP visit) dengan eksposur tepat tanpa mengganggu jalannya acara.",
          },
          {
            category: "Perekaman Video & Audio",
            description:
              "Merekam klip video suasana hotel/event secara stabil (framing variatif) serta audio jernih bila memuat wawancara/testimoni.",
          },
          {
            category: "Kurasi & Backup Aset",
            description:
              "Melakukan seleksi hasil foto/video terbaik dan mencadangkan aset ke bank data hotel berdasarkan tanggal dan nama acara.",
          },
          {
            category: "Retouching Foto",
            description:
              "Mengolah warna, pencahayaan, dan pembersihan noda minor foto secara natural dan representatif terhadap kondisi asli hotel.",
          },
          {
            category: "Editing Video Promosi",
            description:
              "Menyunting video pendek (reels/TikTok/highlight event) dengan ritme menarik, teks ringkas bebas typo, dan audio bebas hak cipta.",
          },
          {
            category: "Grooming & Hospitality",
            description:
              "Berpenampilan rapi sesuai standar grooming/seragam hotel serta menerapkan sikap hospitality (ramah, sopan, proaktif) di area kerja.",
          },
          {
            category: "K3 Area Tamu & NDA",
            description:
              "Menjaga keamanan kabel/tripod di area publik tamu serta menghormati privasi tamu, izin foto, dan kerahasiaan data internal (NDA).",
          },
          {
            category: "Kurasi & Ekspor Multi-Kanal",
            description:
              "Mengkurasi hasil foto/video terbaik sesuai standar estetika brand hotel lalu mengekspornya dalam format siap unggah website, OTA, dan media sosial.",
          },
          {
            category: "Pengembalian Peralatan & 5R",
            description:
              "Mengisi daya baterai, memformat kartu memori setelah backup tuntas, serta menyimpan kembali peralatan dokumentasi ke ruang penyimpanan dalam kondisi bersih.",
          },
        ],
      },
      ...buildDkvTeacherObjectives("DKV_HT"),
    ],
  },

  DKV_AGENSI_2026: {
    id: "DKV_AGENSI_2026",
    category: "DKV",
    shortTitle: "DKV — Agensi Kreatif & Branding",
    dudiSector: "Agensi Kreatif, Studio Desain Grafis & Branding (4 TP)",
    pageRef: "Hal. 1–5, 8–9, 16–17, 33–34",
    label:
      "DKV Bidang Agensi Kreatif & Branding — 4 TP (2 DUDI + 2 Guru · Bobot 70:30)",
    programKeahlian: DKV_PROGRAM,
    concentration: DKV_CONCENTRATION,
    sourceNote:
      "Total 4 TP pas bobot 70% : 30%: 2 TP Instruktur DUDI (bobot 3,5 × 2 = 7,0; masing-masing 10 indikator padat) diturunkan dari Bidang 1 (Brand Identity, Hal. 2–3), Bidang 2 (Social Media, Hal. 4–5), Bidang 4 (Commercial Illustrator, Hal. 8–9), dan Bidang 8 (UI/UX Visual Designer, Hal. 16–17), plus 2 TP Guru Pembimbing verbatim (bobot 1,5 × 2 = 3,0, Hal. 33–34) yang otomatis ter-deduplikasi lintas DUDI DKV.",
    objectives: [
      {
        code: "DKV_AG_TP1",
        title:
          "Merancang identitas visual merek (logo, sistem identitas, brand guidelines) serta ilustrasi komersial dan aset grafis vektor/bitmap sesuai design brief.",
        description:
          "Adaptasi resmi Bidang 1 & 4: Brand Identity, Graphic Designer & Commercial Illustrator (Panduan ATP DKV 2026 Hal. 2–3 & 8–9). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 2–3 & 8–9",
        isVerbatim: false,
        defaultFollowUp:
          "Pendampingan eksplorasi konsep/sketsa merek, perbaikan presisi kurva vektor, serta penyempurnaan buku panduan identitas visual bersama Art Director.",
        indicators: [
          {
            category: "Brief & Riset Visual",
            description:
              "Menganalisis design brief klien, target audiens, serta melakukan riset kompetitor dan menyusun moodboard arah visual.",
          },
          {
            category: "Eksplorasi Logo",
            description:
              "Membuat sketsa eksplorasi logo (logogram/logotype) dan elemen supergrafis yang relevan, orisinal, dan mudah dikenali.",
          },
          {
            category: "Presisi Vektor",
            description:
              "Mendigitalisasi logo dan elemen grafis menggunakan perangkat lunak vektor dengan kurva, proporsi, dan grid yang presisi.",
          },
          {
            category: "Sistem Warna & Tipografi",
            description:
              "Menentukan palet warna (Pantone/CMYK/RGB/Hex) dan pasangan tipografi yang harmonis serta konsisten dengan karakter merek.",
          },
          {
            category: "Brand Guidelines & Mockup",
            description:
              "Menyusun ringkasan panduan merek (GSM: aturan pakai logo, ruang kosong, larangan) beserta mockup penerapan yang realistis.",
          },
          {
            category: "Ilustrasi & Aset Visual",
            description:
              "Menciptakan ilustrasi komersial, maskot, atau set ikonografi modular (vektor/bitmap) yang seragam gaya dan ketebalan garisnya.",
          },
          {
            category: "Kepatuhan HKI",
            description:
              "Menghindari plagiarisme serta menggunakan font dan aset berlisensi resmi studio/klien.",
          },
          {
            category: "Kerapian File Master",
            description:
              "Menata layer, artboard, penamaan file, dan versioning secara rapi sesuai standar manajemen proyek agensi.",
          },
          {
            category: "Paket Serah Terima",
            description:
              "Menyiapkan paket master file lengkap (AI/EPS/PDF/SVG/PNG) siap pakai untuk kebutuhan cetak maupun digital klien.",
          },
          {
            category: "Presentasi & Revisi",
            description:
              "Menjelaskan rasionalisasi konsep secara santun kepada Art Director/tim serta mengeksekusi revisi secara terbuka dan tepat waktu.",
          },
          {
            category: "Standarisasi File Brand Kit",
            description:
              "Menyiapkan paket master aset identitas merek (AI/EPS/SVG/PDF/PNG transparan dan kode warna CMYK/RGB/HEX) sesuai standar handoff agensi.",
          },
          {
            category: "Kerahasiaan Klien (NDA) & Arsip",
            description:
              "Menjaga kerahasiaan materi kampanye klien yang belum rilis (NDA) serta menyusun file proyek di server/cloud agensi sesuai konvensi penamaan tim.",
          },
        ],
      },
      {
        code: "DKV_AG_TP2",
        title:
          "Memproduksi desain konten visual kampanye media sosial/digital serta merancang antarmuka pengguna (UI), UI Kit, dan purwarupa interaktif siap handoff.",
        description:
          "Adaptasi resmi Bidang 2 & 8: Social Media Digital Content & UI/UX Visual Designer (Panduan ATP DKV 2026 Hal. 4–5 & 16–17). Skor biner 0/1 oleh Instruktur DUDI.",
        assessorRole: "INSTRUCTOR",
        weight: 3.5,
        sourcePage: "Hal. 4–5 & 16–17",
        isVerbatim: false,
        defaultFollowUp:
          "Review konsistensi visual kampanye digital, latihan Auto Layout/grid responsif, serta perapian komponen UI Kit dan dokumentasi handoff.",
        indicators: [
          {
            category: "Strategi Konten Digital",
            description:
              "Menerjemahkan content brief/kampanye ke konsep visual yang sesuai tujuan komunikasi dan karakter tiap platform digital.",
          },
          {
            category: "Desain Multi-Format",
            description:
              "Memproduksi desain feed, carousel, story, atau iklan digital (ads) dalam berbagai dimensi rasio secara konsisten.",
          },
          {
            category: "Hierarki & Keterbacaan",
            description:
              "Menerapkan kontras warna, ukuran teks, dan hierarki visual yang cepat terbaca di layar ponsel serta bebas typo.",
          },
          {
            category: "Adaptasi & Aset Dinamis",
            description:
              "Menyiapkan adaptasi visual berseri/template konten atau aset siap gerak (layered) untuk kolaborasi tim motion/copywriter.",
          },
          {
            category: "Wireframe & User Flow",
            description:
              "Menyusun alur pengguna (user flow) dan sketsa/wireframe tata letak halaman web atau aplikasi sesuai kebutuhan fungsional.",
          },
          {
            category: "UI Kit / Design System",
            description:
              "Membangun komponen antarmuka reusable (tombol, input, kartu, ikon, style warna & teks) secara konsisten.",
          },
          {
            category: "High-Fidelity UI",
            description:
              "Merancang tampilan high-fidelity desktop/mobile menggunakan Auto Layout dan responsive grid (mis. 8pt grid).",
          },
          {
            category: "Prototyping Interaktif",
            description:
              "Menghubungkan antarhalaman menjadi clickable prototype untuk menyimulasikan interaksi dasar pengguna.",
          },
          {
            category: "Iterasi & Developer Handoff",
            description:
              "Menyiapkan spesifikasi desain (spacing, warna hex, state) serta mengekspor aset SVG/PNG/WebP bersih siap handoff.",
          },
          {
            category: "Kolaborasi Lintas Tim",
            description:
              "Berkomunikasi proaktif dengan copywriter, account executive, atau developer dan menuntaskan target sesuai tenggat sprint.",
          },
          {
            category: "Uji Usabilitas & Responsivitas",
            description:
              "Melakukan pemeriksaan konsistensi komponen design system, kontras keterbacaan teks, dan kelayakan tata letak UI di ukuran layar mobile maupun desktop.",
          },
          {
            category: "Dokumentasi Handoff & Versi",
            description:
              "Merapikan penamaan layer, frame status, dan catatan spesifikasi desain di Figma/tool kolaborasi sebelum diserahkan kepada tim developer/klien.",
          },
        ],
      },
      ...buildDkvTeacherObjectives("DKV_AG"),
    ],
  },

  DKV_VERBATIM_2026: {
    id: "DKV_VERBATIM_2026",
    category: "DKV",
    shortTitle: "DKV — Umum Verbatim (3 TP PDF)",
    dudiSector: "Referensi Asli PDF: 1 TP DUDI Terpadu + 2 TP Guru",
    pageRef: "Hal. 30–34 (Verbatim)",
    label:
      "DKV Umum — Rubrik Verbatim Lengkap 3 TP (Panduan ATP DKV 2026 Hal. 30–34)",
    programKeahlian: DKV_PROGRAM,
    concentration: DKV_CONCENTRATION,
    sourceNote:
      "100% verbatim dari contoh ATP & Asesmen Akhir Panduan DKV 2026 Hal. 30–34: total 3 TP (1 TP Instruktur DUDI terpadu 14 indikator, bobot 7,0 / 70% + 2 TP Guru Pembimbing 8 indikator total, bobot 3,0 / 30%). Gunakan jika sekolah/DUDI memilih format 1 TP teknis tunggal.",
    objectives: [
      {
        code: "DKV_VB_TP1",
        title:
          "Merancang karya desain komunikasi visual (identitas merek, kemasan, media promosi cetak, dan konten digital) yang komunikatif, estetis, dan solutif dengan menerapkan prinsip desain, tipografi, nirmana warna, hierarki visual, tata letak (grid system), serta menyiapkan dokumen Final Artwork (FA) siap produksi (pracetak/ekspor digital) berdasarkan design brief, dan bekerja secara disiplin, komunikatif, serta kolaboratif sesuai standar industri kreatif.",
        description:
          "Asesmen Akhir PKL oleh Instruktur Dunia Kerja — 14 indikator unjuk kerja verbatim (Panduan ATP DKV 2026 Hal. 30–31).",
        assessorRole: "INSTRUCTOR",
        weight: 7,
        sourcePage: "Hal. 30–32",
        isVerbatim: true,
        defaultFollowUp:
          "Mendapatkan pendampingan satu lawan satu (one-on-one mentoring) secara intensif dari instruktur dunia kerja dan wajib mengulang proses perancangan serta penyiapan Final Artwork pada proyek dasar yang sama hingga mencapai standar mutu minimal studio.",
        indicators: [
          {
            category: "A. Perancangan Visual dan Eksekusi Teknis Desain",
            description:
              "Konsep visual, moodboard, dan sketsa tata letak menjawab permasalahan pada design brief serta sesuai dengan panduan identitas merek (Brand Guidelines) klien.",
          },
          {
            category: "A. Perancangan Visual dan Eksekusi Teknis Desain",
            description:
              "Menerapkan prinsip desain komunikasi visual (hierarki visual jelas, komposisi seimbang di atas sistem grid, dan palet warna harmonis).",
          },
          {
            category: "A. Perancangan Visual dan Eksekusi Teknis Desain",
            description:
              "Penataan tipografi komunikatif, proporsional, mudah dibaca (legible & readable), dan telah melalui pemeriksaan ketelitian teks (bebas typo).",
          },
          {
            category: "A. Perancangan Visual dan Eksekusi Teknis Desain",
            description:
              "Pengolahan aset foto/ilustrasi/vektor rapi dan tajam (clipping/masking bersih, proporsi tidak distorsi/stretched, resolusi memadai).",
          },
          {
            category: "A. Perancangan Visual dan Eksekusi Teknis Desain",
            description:
              "Dokumen Final Artwork (FA) memenuhi standar teknis produksi: pengaturan mode warna (CMYK/RGB), bleed, margin aman, crop marks, konversi kurva font (create outlines), serta pembuatan dummy/preview akurat.",
          },
          {
            category: "B. Manajemen Kerja dan Disiplin Produksi",
            description:
              "Menyelesaikan target pekerjaan desain harian dan revisi tepat waktu sesuai tenggat (deadline) tanpa perlu berulang kali diingatkan.",
          },
          {
            category: "B. Manajemen Kerja dan Disiplin Produksi",
            description:
              "Mengelola file kerja dan aset (kerapian layer, struktur folder, linked files/package, penamaan file, dan versioning) dengan rapi dan konsisten sesuai POS studio.",
          },
          {
            category: "B. Manajemen Kerja dan Disiplin Produksi",
            description:
              "Mencatat seluruh rincian feedback asistensi dari instruktur/Art Director dengan teliti dan tidak mengulangi kesalahan teknis yang sama pada revisi berikutnya.",
          },
          {
            category: "C. Komunikasi dan Kolaborasi Tim",
            description:
              "Berkomunikasi secara proaktif dan santun (melaporkan progres pekerjaan, mengonfirmasi brief yang kurang jelas, dan menyampaikan kendala teknis lebih awal).",
          },
          {
            category: "C. Komunikasi dan Kolaborasi Tim",
            description:
              "Berkolaborasi secara harmonis dengan rekan tim lintas fungsi (desainer lain, copywriter, account executive, fotografer, atau operator cetak) tanpa menimbulkan konflik.",
          },
          {
            category: "C. Komunikasi dan Kolaborasi Tim",
            description:
              "Menerima kritik dan arahan revisi desain secara profesional tanpa sikap defensif, serta mengeksekusi perbaikan dengan sigap.",
          },
          {
            category: "D. Profesionalisme, Etika HKI, dan Kerahasiaan",
            description:
              "Mematuhi etika Hak Kekayaan Intelektual (menggunakan font, foto, dan elemen grafis berlisensi resmi studio/klien serta tidak melakukan plagiarisme) dan menjaga kerahasiaan proyek (NDA).",
          },
          {
            category: "D. Profesionalisme, Etika HKI, dan Kerahasiaan",
            description:
              "Hadir tepat waktu dan mematuhi tata tertib serta keselamatan kerja (K3LH) di lingkungan studio/percetakan.",
          },
          {
            category: "D. Profesionalisme, Etika HKI, dan Kerahasiaan",
            description:
              "Menyerahkan paket file akhir (Final Artwork dan source file) dalam format dan spesifikasi yang tepat sesuai permintaan.",
          },
        ],
      },
      ...buildDkvTeacherObjectives("DKV_VB"),
    ],
  },
};
