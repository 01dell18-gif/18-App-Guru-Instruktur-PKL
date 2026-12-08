import {
  getEffectiveAiConfig,
  fetchCompatibleGeminiModels,
  redactSecret,
  DEFAULT_GEMINI_MODEL,
} from "./ai-config";
import {
  PROFIL_LULUSAN_OPTIONS,
  teachingModuleContentSchema,
  type TeachingModuleContent,
} from "./module-types";

export interface ModuleObjectiveInput {
  id: string;
  title: string;
  description?: string | null;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  weight: number;
  defaultFollowUp?: string | null;
  concentration?: string | null;
  indicators: Array<{
    category?: string | null;
    description: string;
  }>;
}

export interface ModuleBuildContext {
  schoolName: string;
  teacherName: string;
  teacherNip: string;
  dudiName: string;
  dudiAddress: string;
  instructorName: string;
  programKeahlian: string;
  concentration: string;
  jobTitles: string[];
  classSemester: string;
  duration: string;
  academicYear: string;
  kkm: number;
  customTitle?: string;
  focusTopic?: string;
  objectives: ModuleObjectiveInput[];
}

interface MajorProfile {
  dimensi: string[];
  lintasDisiplin: string[];
  digitalTools: string[];
  k3lh: string[];
  selfCheckExtra: Array<{
    category: string;
    statement: string;
    expectedAnswer: "Benar" | "Salah";
  }>;
  pedagogiFocus: string;
  lingkunganDesc: string;
}

function resolveMajorProfile(concentration: string): MajorProfile {
  const c = concentration.toLowerCase();
  if (c.includes("desain komunikasi visual") || c.includes("dkv")) {
    return {
      dimensi: ["Kreativitas", "Kolaborasi", "Kemandirian", "Komunikasi", "Penalaran Kritis"],
      lintasDisiplin: [
        "Dasar-dasar DKV (nirmana, tipografi, warna, fotografi)",
        "Bahasa Indonesia & Bahasa Inggris (copywriting & pemahaman brief)",
        "Informatika & Kewirausahaan Kreatif",
      ],
      digitalTools: [
        "Perangkat lunak kreatif industri (Adobe Photoshop/Illustrator/Premiere/After Effects, CorelDRAW, Figma, atau Canva Pro).",
        "Penyimpanan awan (Google Drive/NAS) untuk manajemen file kerja, revisi, dan penamaan versi Final Artwork.",
        "Dokumentasi logbook harian, portofolio karya (dengan mematuhi NDA klien), serta komunikasi WhatsApp/email resmi.",
      ],
      k3lh: [
        "Memeriksa keamanan kabel daya, lampu studio, komputer/mesin cetak sebelum dioperasikan.",
        "Menerapkan ergonomi duduk & istirahat mata berkala (aturan 20-20-20) saat kerja di depan monitor.",
        "Mematuhi ketentuan kerahasiaan proyek (NDA), hak cipta aset/font/musik legal, serta 5R area studio.",
      ],
      selfCheckExtra: [
        {
          category: "Pra-produksi & Brief",
          statement: "Desain atau pemotretan dapat langsung diproduksi tanpa membaca brief klien terlebih dahulu.",
          expectedAnswer: "Salah",
        },
        {
          category: "Etika & NDA",
          statement: "File proyek klien yang belum dirilis boleh dibagikan bebas ke media sosial pribadi.",
          expectedAnswer: "Salah",
        },
      ],
      pedagogiFocus: "observasi alur brief-ke-produksi, asistensi kreatif, review/kritik karya (critique session), dan praktik produksi nyata",
      lingkunganDesc: "studio kreatif, ruang produksi foto/video, unit percetakan, atau divisi kreatif mitra dunia kerja dengan ritme kerja berbasis tenggat (deadline) dan standar mutu klien",
    };
  }
  if (c.includes("komputer dan jaringan") || c.includes("tkj")) {
    return {
      dimensi: ["Penalaran Kritis", "Kemandirian", "Kolaborasi", "Komunikasi", "Kreativitas"],
      lintasDisiplin: [
        "Dasar-dasar TJKT (pengalamatan IP, transmisi, perangkat jaringan)",
        "Matematika (subnetting biner/CIDR, perhitungan redaman dBm)",
        "Bahasa Inggris Teknis (membaca manual perangkat & log sistem)",
      ],
      digitalTools: [
        "Utilitas konfigurasi & diagnostik (Winbox/CLI MikroTik/Cisco, SSH, ping/traceroute, OPM/LAN tester).",
        "Dashboard NMS/monitoring jaringan (The Dude/Zabbix/PRTG/Grafana) dan sistem ticketing gangguan.",
        "Dokumentasi topologi, backup konfigurasi, dan pelaporan Work Order digital (mematuhi NDA klien).",
      ],
      k3lh: [
        "Mengenakan APD sesuai area kerja (sepatu safety, rompi, sarung tangan; helm/body harness bila bekerja di ketinggian).",
        "Membuang potongan pecahan serat optik ke wadah khusus (sharps container) dan mencegah muatan elektrostatis (ESD).",
        "Mengamankan sumber listrik sebelum membongkar perangkat serta menjaga kerahasiaan kredensial/IP klien (NDA).",
      ],
      selfCheckExtra: [
        {
          category: "K3LH Optik & Listrik",
          statement: "Sisa potongan serat optik aman dibuang ke tempat sampah kertas biasa.",
          expectedAnswer: "Salah",
        },
        {
          category: "Keamanan Jaringan",
          statement: "Backup konfigurasi perangkat wajib dilakukan sebelum mengubah konfigurasi jaringan produksi.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "pembacaan Work Order & topologi, staging di lab/workshop, instalasi lapangan terawasi, serta troubleshooting sistematis",
      lingkunganDesc: "kantor ISP, ruang NOC/server/data center, workshop IT, dan lokasi instalasi pelanggan nyata sesuai standar SLA dan K3LH telekomunikasi",
    };
  }
  if (c.includes("farmasi")) {
    return {
      dimensi: ["Penalaran Kritis", "Kemandirian", "Kolaborasi", "Komunikasi", "Kesehatan"],
      lintasDisiplin: [
        "Farmasetika, Farmakologi Dasar & Kimia Farmasi",
        "Matematika (perhitungan dosis, pengenceran, persentase, dan stok)",
        "Etika Profesi Kesehatan & Komunikasi Terapeutik",
      ],
      digitalTools: [
        "Sistem informasi apotek/SIMRS untuk pencatatan resep, kartu stok digital, dan pengecekan harga/ketersediaan.",
        "Pustaka obat digital resmi (ISO, MIMS, Farmakope Indonesia, Pionas BPOM) sebagai rujukan ilmiah.",
        "Koordinasi daring (WhatsApp/logbook) antara murid, guru pembimbing, dan apoteker tanpa menyebarkan data pribadi pasien.",
      ],
      k3lh: [
        "Menerapkan cuci tangan higienis (5 momen PPI) serta mengenakan jas/seragam kerja, masker, dan sarung tangan bersih.",
        "Menerapkan kewaspadaan obat LASA (Look-Alike Sound-Alike), High Alert, serta prinsip FEFO/FIFO & suhu cold chain.",
        "Melakukan pemeriksaan ganda (double check) di bawah supervisi Apoteker/TVF dan menjaga kerahasiaan rekam medis pasien.",
      ],
      selfCheckExtra: [
        {
          category: "Keselamatan Pasien",
          statement: "Peracikan obat boleh dilakukan tanpa membersihkan mortir/stamper dan tanpa verifikasi perhitungan dosis.",
          expectedAnswer: "Salah",
        },
        {
          category: "Penyimpanan Obat",
          statement: "Prinsip FEFO berarti obat yang tanggal kedaluwarsanya lebih dekat dikeluarkan terlebih dahulu.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "observasi alur pelayanan kefarmasian, simulasi & verifikasi perhitungan, diskusi kasus resep, dan praktik langsung di bawah supervisi Apoteker/TVF",
      lingkunganDesc: "fasilitas pelayanan kefarmasian nyata (Apotek, IFRS, Puskesmas, Klinik, atau PBF) yang menerapkan Standar Pelayanan Kefarmasian dan prinsip patient safety",
    };
  }
  if (c.includes("perbankan")) {
    return {
      dimensi: ["Kemandirian", "Kolaborasi", "Komunikasi", "Penalaran Kritis", "Kewargaan"],
      lintasDisiplin: [
        "Akuntansi Perbankan & Ekonomi Keuangan",
        "Matematika Keuangan (bunga flat/anuitas, margin syariah, balancing)",
        "Bahasa Indonesia & Etika Komunikasi Layanan Prima (Service Excellence)",
      ],
      digitalTools: [
        "Core Banking System (CBS) / aplikasi koperasi (sesuai hak akses simulasi/supervisi) dan spreadsheet rekonsiliasi.",
        "Kanal perbankan digital (Mobile Banking, QRIS, e-channel) untuk asistensi edukasi nasabah.",
        "Alat bantu scanner arsip warkat, mesin hitung/detektor UV, dan logbook harian (tanpa mencatat data rahasia nasabah).",
      ],
      k3lh: [
        "Menerapkan standar grooming perbankan, clean desk policy, dan ergonomi kerja loket/kantor.",
        "Menjaga ketat rahasia bank, saldo, PIN, OTP, dan data pribadi nasabah sesuai UU Perbankan & prinsip KYC/APU-PPT.",
        "Mematuhi prosedur dual control pada penanganan uang tunai, warkat, dan dokumen agunan/arsip.",
      ],
      selfCheckExtra: [
        {
          category: "Kerahasiaan Bank",
          statement: "Petugas boleh meminta kode OTP atau PIN Mobile Banking nasabah untuk mempercepat aktivasi aplikasi.",
          expectedAnswer: "Salah",
        },
        {
          category: "Prinsip KYC/CDD",
          statement: "Identitas nasabah harus diverifikasi kelengkapan dan keabsahannya saat pembukaan rekening.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "role-play Service Excellence, observasi front office/back office, verifikasi dokumen terpandu, dan praktik balancing harian di bawah supervisi",
      lingkunganDesc: "kantor layanan perbankan/BPR/LKM/KSP nyata dengan budaya kerja integritas tinggi, ketepatan batas cut-off, dan kepatuhan regulasi",
    };
  }
  if (c.includes("akuntansi")) {
    return {
      dimensi: ["Penalaran Kritis", "Kemandirian", "Kolaborasi", "Komunikasi", "Kewargaan"],
      lintasDisiplin: [
        "Akuntansi Keuangan, Perpajakan & Komputer Akuntansi",
        "Matematika Bisnis & Pengolahan Angka (Spreadsheet)",
        "Etika Profesi Akuntan & Regulasi Perpajakan (SAK / KUP)",
      ],
      digitalTools: [
        "Perangkat lunak akuntansi / Cloud ERP (Accurate, MYOB, Zahir, Jurnal, atau sistem internal instansi).",
        "Microsoft Excel / Google Sheets (SUMIF, VLOOKUP/XLOOKUP, Pivot Table) untuk rekonsiliasi & Kertas Kerja Pemeriksaan.",
        "Aplikasi administrasi pajak (draf e-Faktur/Coretax/bukti potong sesuai supervisi) dan pengarsipan PDF digital.",
      ],
      k3lh: [
        "Menerapkan kerapian meja kerja (5R), ergonomi kerja komputer, serta keamanan kabel dan mesin kantor.",
        "Menjaga kerahasiaan penuh data keuangan, gaji, pajak, dan dokumen klien (NDA).",
        "Melakukan backup file kerja secara rutin dan tidak mengubah/menghapus dokumen transaksi tanpa otorisasi.",
      ],
      selfCheckExtra: [
        {
          category: "Integritas Data",
          statement: "Bukti transaksi yang kurang lengkap boleh langsung dijurnal dengan angka perkiraan tanpa konfirmasi.",
          expectedAnswer: "Salah",
        },
        {
          category: "Siklus Akuntansi",
          statement: "Rekonsiliasi bank bertujuan mencocokkan saldo buku bank perusahaan dengan rekening koran.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "verifikasi dokumen sumber, studi kasus penjurnalan & rekonsiliasi, asistensi KKP/pajak, dan umpan balik ketelitian oleh akuntan senior",
      lingkunganDesc: "kantor jasa akuntan (KAP/KJA/KKP), divisi finance perusahaan, atau instansi pemerintah/BUMD dengan standar ketelitian & tenggat tutup buku",
    };
  }
  if (c.includes("bisnis digital")) {
    return {
      dimensi: ["Kreativitas", "Komunikasi", "Kolaborasi", "Kemandirian", "Penalaran Kritis"],
      lintasDisiplin: [
        "Pemasaran Digital, Perencanaan Bisnis & Komunikasi Bisnis",
        "Bahasa Indonesia & Inggris (copywriting AIDA/PAS & SEO keyword)",
        "Matematika & Statistika Dasar (analitik CTR, ER, margin, ROAS)",
      ],
      digitalTools: [
        "Platform media sosial & marketplace (Instagram, TikTok, Shopee, Tokopedia, Meta Business Suite, Seller Center).",
        "Aplikasi produksi konten (CapCut, Canva, Adobe) & manajemen kalender editorial (Notion/Trello/Google Sheets).",
        "Dashboard analitik performa, WhatsApp Business CRM, dan alat cetak resi/fulfillment (jika omnichannel).",
      ],
      k3lh: [
        "Memastikan keamanan instalasi listrik lampu/kamera/charger saat sesi foto atau live streaming.",
        "Menerapkan etika komunikasi digital, anti-spam, perlindungan privasi data pembeli, serta bebas klaim menyesatkan.",
        "Menjaga keamanan alat potong (cutter/tape) dan 5R area packing apabila menangani order fulfillment.",
      ],
      selfCheckExtra: [
        {
          category: "Etika Digital",
          statement: "Data nomor telepon dan alamat pembeli dapat dibagikan ke pihak luar tanpa izin.",
          expectedAnswer: "Salah",
        },
        {
          category: "Copywriting & SEO",
          statement: "Judul produk di marketplace sebaiknya memuat kata kunci relevan dan spesifikasi akurat.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "riset audiens & produk, produksi konten/listing berbasis brief, eksekusi kampanye/live terawasi, dan evaluasi metrik performa nyata",
      lingkunganDesc: "agensi pemasaran digital, studio live commerce, brand enabler, atau divisi digital ritel yang dinamis dan berorientasi data konversi",
    };
  }
  if (c.includes("perkantoran")) {
    return {
      dimensi: ["Komunikasi", "Kolaborasi", "Kemandirian", "Penalaran Kritis", "Kewargaan"],
      lintasDisiplin: [
        "Kearsipan, Korespondensi, Teknologi Perkantoran & Humas/Protokol",
        "Bahasa Indonesia Baku (tata naskah dinas & surat bisnis)",
        "Informatika (pengolah kata, spreadsheet, E-Office/DMS)",
      ],
      digitalTools: [
        "Aplikasi perkantoran (Microsoft Office / Google Workspace) dan manajemen agenda (Google Calendar / Outlook).",
        "Sistem E-Office / DMS (seperti Srikandi untuk instansi pemerintah) serta alat pemindai alih media arsip digital.",
        "Mesin kantor multifungsi (printer, scanner, fotokopi, paper shredder) dan sistem buku tamu digital (VMS).",
      ],
      k3lh: [
        "Menerapkan grooming rapi, ergonomi kerja kantor, serta keselamatan pengoperasian mesin fotokopi/paper shredder.",
        "Menjaga kerahasiaan surat/naskah dinas, data kepegawaian, serta arsip klien sesuai klasifikasi keamanan dokumen.",
        "Menerapkan budaya kerja 5R pada meja layanan, lemari arsip, dan ruang rapat.",
      ],
      selfCheckExtra: [
        {
          category: "Kearsipan",
          statement: "Dokumen digital hasil pemindaian tidak memerlukan standar penamaan file karena cukup disimpan acak.",
          expectedAnswer: "Salah",
        },
        {
          category: "Layanan Prima",
          statement: "Tamu dan panggilan telepon harus dicatat identitas serta keperluannya secara lengkap dan sopan.",
          expectedAnswer: "Benar",
        },
      ],
      pedagogiFocus: "observasi tata kelola kantor, simulasi layanan prima & tata naskah, praktik registrasi-disposisi-arsip, dan pendampingan staf administrasi",
      lingkunganDesc: "lingkungan kerja kantor korporasi/BUMN, instansi pemerintah/PTSP, atau back office jasa profesional dengan budaya tertib administrasi dan etika kerja",
    };
  }
  if (c.includes("sepeda motor") || c.includes("tsm")) {
    return {
      dimensi: ["Kemandirian", "Penalaran Kritis", "Kolaborasi", "Komunikasi", "Kesehatan"],
      lintasDisiplin: [
        "Teknologi Dasar Otomotif, Mesin, Sasis & Kelistrikan Sepeda Motor",
        "Matematika & Fisika (pengukuran mikrometer/feeler gauge, torsi, hukum Ohm)",
        "Bahasa Inggris Teknis (Buku Pedoman Reparasi & kode DTC scanner)",
      ],
      digitalTools: [
        "Diagnostic scanner EFI (HDS/YDT/SDS/universal) & multimeter digital untuk pengukuran parameter kelistrikan/sensor.",
        "Buku Pedoman Reparasi (BPR) / service manual digital serta sistem pencatatan PKB (Work Order).",
        "Dokumentasi jobsheet, logbook harian, dan foto hasil servis (sesuai izin bengkel).",
      ],
      k3lh: [
        "Wajib mengenakan wearpack rapi, sepatu safety, serta sarung tangan isolator & prosedur LOTO bila menangani motor listrik (EV).",
        "Memasang fender cover, menyiapkan baki penampung oli/aki, serta memilah limbah B3 bengkel sesuai aturan.",
        "Melepas terminal negatif baterai terlebih dahulu, memastikan area bebas percikan api, dan mengencangkan baut kritis sesuai torsi.",
      ],
      selfCheckExtra: [
        {
          category: "K3 Kelistrikan",
          statement: "Saat melepas baterai sepeda motor, kabel kutub negatif (-) harus dilepas terlebih dahulu.",
          expectedAnswer: "Benar",
        },
        {
          category: "Keselamatan Kerja",
          statement: "Oli bekas dan aki rusak boleh dibuang langsung ke saluran air biasa.",
          expectedAnswer: "Salah",
        },
      ],
      pedagogiFocus: "pembacaan PKB & BPR, demonstrasi oleh mekanik senior, praktik langsung di stall kerja terawasi, dan final inspection berbasis checklist",
      lingkunganDesc: "bengkel resmi 3S, bengkel umum/multi-merek, atau unit perakitan/motor listrik (EV) dengan standar K3LH, budaya 5R, dan ketepatan teknis tinggi",
    };
  }

  return {
    dimensi: ["Penalaran Kritis", "Kreativitas", "Kolaborasi", "Kemandirian", "Komunikasi"],
    lintasDisiplin: [
      `Mata pelajaran Dasar-dasar Program Keahlian ${concentration || "terkait"}`,
      "Bahasa Indonesia & Bahasa Inggris (komunikasi kerja & pemahaman POS)",
      "Informatika & Projek Kreatif dan Kewirausahaan (PKK)",
    ],
    digitalTools: [
      "Perangkat lunak/aplikasi operasional yang berlaku di unit kerja mitra DUDI.",
      "Dokumentasi kegiatan belajar melalui foto/catatan kerja sesuai izin & NDA mitra.",
      "Aplikasi komunikasi daring untuk koordinasi antara murid, guru pembimbing, dan instruktur DUDI.",
    ],
    k3lh: [
      "Mengenakan seragam kerja/APD sesuai ketentuan keselamatan tempat PKL.",
      "Menerapkan budaya kerja 5R (Ringkas, Rapi, Resik, Rawat, Rajin) di area kerja.",
      "Mematuhi POS, etika profesi, tata tertib jam kerja, dan kerahasiaan data mitra DUDI.",
    ],
    selfCheckExtra: [
      {
        category: "Budaya Kerja & K3LH",
        statement: "Setiap pekerjaan di tempat PKL harus mengikuti Prosedur Operasional Standar (POS) dan K3LH yang berlaku.",
        expectedAnswer: "Benar",
      },
      {
        category: "Kerahasiaan",
        statement: "Data internal tempat PKL boleh dipublikasikan bebas tanpa persetujuan instruktur.",
        expectedAnswer: "Salah",
      },
    ],
    pedagogiFocus: "observasi proses kerja, diskusi & tanya jawab POS, demonstrasi terpandu, serta praktik kerja langsung di bawah supervisi instruktur",
    lingkunganDesc: "lingkungan kerja nyata di mitra dunia kerja yang membentuk kebiasaan kerja, target mutu, disiplin waktu, dan karakter profesional",
  };
}

/**
 * Generator Modul Ajar Lokal/Offline berbasis database TP aktual & struktur resmi
 * Panduan Mapel PKL SMK Revisi 27/8/2026 (Hal. 51–63, 79–97, 210–215).
 */
export function buildTemplateTeachingModule(ctx: ModuleBuildContext): {
  title: string;
  content: TeachingModuleContent;
} {
  const profile = resolveMajorProfile(ctx.concentration);
  const instObjs = ctx.objectives.filter((o) => o.assessorRole === "INSTRUCTOR");
  const teachObjs = ctx.objectives.filter((o) => o.assessorRole === "TEACHER");
  const primaryObjs = instObjs.length > 0 ? instObjs : ctx.objectives;

  const uniqueCategories = Array.from(
    new Set(
      primaryObjs
        .flatMap((o) => o.indicators.map((i) => i.category?.trim() || ""))
        .filter(Boolean)
    )
  );

  const defaultTitle =
    ctx.customTitle?.trim() ||
    (ctx.focusTopic?.trim()
      ? `Perencanaan Pembelajaran PKL: ${ctx.focusTopic.trim()} — ${ctx.dudiName}`
      : `Perencanaan Pembelajaran PKL ${ctx.concentration} — ${ctx.dudiName}`);

  const tpListInline = primaryObjs
    .map((o, i) => `${i + 1}) ${o.title.replace(/\.$/, "")}`)
    .join("; ");

  const jobTitleText =
    ctx.jobTitles.length > 0
      ? ctx.jobTitles.join(", ")
      : `Asisten / Staf Junior ${ctx.concentration}`;

  // Susun Asesmen Mandiri Benar/Salah (Hal. 54 & 210) dari indikator aktual + item K3LH/etika
  const selfItems: TeachingModuleContent["asesmenMandiri"] = [];
  const sampleInds = primaryObjs.flatMap((o) =>
    o.indicators.map((ind) => ({
      cat: ind.category?.trim() || "Prosedur Kerja",
      desc: ind.description.trim().replace(/\.$/, ""),
    }))
  );
  const picked = sampleInds.filter((_, idx) => idx % Math.max(1, Math.floor(sampleInds.length / 6)) === 0).slice(0, 6);
  for (const item of picked) {
    selfItems.push({
      category: item.cat,
      statement: `Pada pelaksanaan tugas di ${ctx.dudiName}, murid wajib ${item.desc.charAt(0).toLowerCase()}${item.desc.slice(1)}.`,
      expectedAnswer: "Benar",
    });
  }
  for (const ex of profile.selfCheckExtra) {
    selfItems.push(ex);
  }
  if (selfItems.length === 0) {
    selfItems.push({
      category: "Kesiapan Umum",
      statement: `Murid memahami alur kerja dasar dan tata tertib K3LH yang berlaku di ${ctx.dudiName}.`,
      expectedAnswer: "Benar",
    });
  }

  // Susun Langkah Mengaplikasi langsung dari kategori/indikator TP DUDI
  const applySteps: string[] = [
    `Pada tahap ini murid terlibat secara bertahap dalam pekerjaan nyata di ${ctx.dudiName} (${jobTitleText}) di bawah supervisi langsung Instruktur Dunia Kerja (${ctx.instructorName}).`,
  ];
  if (uniqueCategories.length > 0) {
    uniqueCategories.slice(0, 6).forEach((cat) => {
      const matched = primaryObjs
        .flatMap((o) => o.indicators)
        .filter((i) => (i.category?.trim() || "") === cat)
        .slice(0, 2)
        .map((i) => i.description.replace(/\.$/, ""))
        .join("; serta ");
      applySteps.push(`Tahap ${cat}: ${matched}.`);
    });
  } else {
    primaryObjs.forEach((o) => {
      applySteps.push(`Melaksanakan tugas kerja untuk mencapai TP: "${o.title}" sesuai POS dan standar mutu ${ctx.dudiName}.`);
    });
  }
  applySteps.push(
    "Murid mencatat tahapan pekerjaan, data non-rahasia, dan kendala pada jurnal kegiatan harian (logbook) dan lembar kerja (job sheet) untuk divalidasi instruktur.",
    "Instruktur dunia kerja mengamati unjuk kerja menggunakan rubrik observasi skor biner (0/1) dan memberikan umpan balik langsung; aktivitas ini dapat diulang (Penugasan 1, 2, 3, dst.) hingga mencapai ketuntasan."
  );

  // Susun Job Sheet steps dari kategori unik
  const jobSteps =
    uniqueCategories.length >= 3
      ? uniqueCategories.slice(0, 6).map((cat) => {
          const inds = primaryObjs
            .flatMap((o) => o.indicators)
            .filter((i) => (i.category?.trim() || "") === cat)
            .map((i) => i.description.replace(/\.$/, ""))
            .join("; ");
          return {
            title: cat,
            instruction: `Catat tahapan, alat/bahan, hasil kerja, atau bukti verifikasi untuk aspek: ${inds}.`,
          };
        })
      : [
          {
            title: "Persiapan & Analisis Tugas (Brief / Work Order)",
            instruction: "Tuliskan ringkasan instruksi kerja, target mutu, alat/bahan/software yang disiapkan, serta pengecekan K3LH awal.",
          },
          {
            title: "Pelaksanaan Prosedur Kerja Utama",
            instruction: `Uraikan langkah kerja yang dilakukan secara runtut sesuai POS ${ctx.dudiName} beserta catatan parameter/spesifikasi penting.`,
          },
          {
            title: "Pemeriksaan Mutu (Quality Control / Double Check)",
            instruction: "Catat hasil pemeriksaan mandiri, kendala yang muncul, serta tindakan perbaikan/revisi sebelum diserahkan ke instruktur.",
          },
          {
            title: "Serah Terima, Dokumentasi & 5R",
            instruction: "Catat hasil akhir/output, lokasi penyimpanan arsip/file, kebersihan area kerja, serta paraf verifikasi instruktur.",
          },
        ];

  const firstFailFollowUp =
    primaryObjs.find((o) => o.defaultFollowUp?.trim())?.defaultFollowUp?.trim() ||
    `Mendapat pendampingan satu lawan satu (one-on-one mentoring) dari Instruktur ${ctx.dudiName} dan Guru Pembimbing, serta wajib mengulang penugasan pada indikator yang belum tuntas hingga mencapai skor minimal ${ctx.kkm}.`;

  const instShort = (idx: number, fb: string) =>
    instObjs[idx]?.title
      ? `TP DUDI ${idx + 1}: ${instObjs[idx].title.slice(0, 48)}${
          instObjs[idx].title.length > 48 ? "…" : ""
        }`
      : fb;
  const teachShort = (idx: number, fb: string) =>
    teachObjs[idx]?.title
      ? `TP Guru ${idx + 1}: ${teachObjs[idx].title.slice(0, 48)}${
          teachObjs[idx].title.length > 48 ? "…" : ""
        }`
      : fb;

  const rencanaEnamBulan = [
    {
      bulanKe: "Bulan 1 (Minggu 1–4)",
      fokusTahap: "Orientasi (8 JP), K3LH & Tahap Memahami",
      keterkaitanTp: `${instShort(0, "TP DUDI 1 (Pengenalan POS & Dasar)")}; ${teachShort(0, "TP Guru 1 (Disiplin & Logbook)")}`,
      kegiatanUtama: `Pengenalan struktur organisasi, alur bisnis, budaya kerja, POS & K3LH di ${ctx.dudiName}; demonstrasi instruktur; pengerjaan & validasi Asesmen Mandiri; observasi tugas awal dan mulai mengisi jurnal harian PKL.`,
      targetBukti: "Hasil Asesmen Mandiri tervalidasi, catatan POS/K3LH, logbook Bulan 1 terverifikasi.",
    },
    {
      bulanKe: "Bulan 2 (Minggu 5–8)",
      fokusTahap: "Asistensi Terbimbing (Mengaplikasi Awal)",
      keterkaitanTp: `${instShort(0, "TP DUDI 1")}; ${teachShort(0, "TP Guru 1 (Tanggung Jawab)")}`,
      kegiatanUtama: `Keterlibatan bertahap pada tugas nyata tahap persiapan & pelaksanaan dasar di bawah supervisi ketat Instruktur ${ctx.instructorName}; pembiasaan disiplin hadir, dokumentasi pekerjaan, dan evaluasi formatif awal.`,
      targetBukti: "Job Sheet Penugasan 1, skor observasi biner 0/1 Penugasan 1 (TP DUDI 1), logbook Bulan 2.",
    },
    {
      bulanKe: "Bulan 3 (Minggu 9–12)",
      fokusTahap: "Praktik Terawasi & Penguatan Mutu (Mengaplikasi)",
      keterkaitanTp: `${instShort(0, "TP DUDI 1")}; ${instShort(1, "TP DUDI 2")}; ${teachShort(0, "TP Guru 1")}`,
      kegiatanUtama: `Pelaksanaan alur kerja penuh pada kompetensi inti (${uniqueCategories.slice(0, 4).join(", ") || ctx.concentration}), pemeriksaan mutu (QC) mandiri sebelum serah terima, serta kunjungan monitoring tengah PKL oleh Guru Pembimbing (${ctx.teacherName}).`,
      targetBukti: "Job Sheet Penugasan 2, skor observasi 0/1 (TP DUDI 1 & 2), catatan monitoring tengah PKL.",
    },
    {
      bulanKe: "Bulan 4 (Minggu 13–16)",
      fokusTahap: "Pendalaman Kompetensi, Pengulangan Indikator & Observasi Bisnis",
      keterkaitanTp: `${instShort(1, "TP DUDI 2")}; ${teachShort(1, "TP Guru 2 (Alur Bisnis & Wirausaha)")}`,
      kegiatanUtama: `Peningkatan variasi & kompleksitas pekerjaan nyata di ${ctx.dudiName}, tindak lanjut pengulangan khusus pada indikator yang masih bernilai 0, serta mulai mengumpulkan data observasi alur bisnis, pelanggan, dan peluang wirausaha.`,
      targetBukti: "Job Sheet Penugasan 3, perbaikan indikator skor 0, kerangka laporan observasi bisnis.",
    },
    {
      bulanKe: "Bulan 5 (Minggu 17–20)",
      fokusTahap: "Kemandirian Kerja & Penyusunan Portofolio / Laporan PKL",
      keterkaitanTp: `${instShort(0, "TP DUDI 1")}; ${instShort(1, "TP DUDI 2")}; ${teachShort(0, "TP Guru 1")}; ${teachShort(1, "TP Guru 2")}`,
      kegiatanUtama: `Pelaksanaan pekerjaan secara mandiri terawasi sesuai target waktu & standar mutu industri, kompilasi portofolio hasil kerja non-rahasia, serta pembimbingan penyusunan draf Laporan Akhir PKL bersama Guru Pembimbing.`,
      targetBukti: "Portofolio bukti kerja, skor observasi lanjutan TP DUDI, draf Laporan PKL & logbook Bulan 5.",
    },
    {
      bulanKe: "Bulan 6 (Minggu 21–24)",
      fokusTahap: "Refleksi, Asesmen Sumatif Akhir & Presentasi Hasil PKL",
      keterkaitanTp: `Seluruh TP Aktif (${instObjs.length} TP DUDI + ${teachObjs.length} TP Guru)`,
      kegiatanUtama: `Pengisian Jurnal Refleksi Murid, asesmen sumatif akhir TP DUDI oleh Instruktur, verifikasi kelengkapan logbook (TP Guru 1), presentasi laporan alur bisnis & peluang wirausaha (TP Guru 2), serta konsolidasi Daftar Nilai Akhir PKL.`,
      targetBukti: "Jurnal Refleksi, Laporan Akhir & bahan presentasi, Daftar Nilai Akhir PKL tervalidasi.",
    },
  ];

  const content: TeachingModuleContent = {
    dimensiProfilLulusan: profile.dimensi,
    kesiapanMurid: `Murid kelas ${ctx.classSemester} Fase F konsentrasi ${ctx.concentration} telah menuntaskan pembelajaran dasar kejuruan di ${ctx.schoolName}. Kesiapan teknis, sikap kerja, dan pemahaman K3LH selama PKL 6 bulan di ${ctx.dudiName} dipetakan melalui Asesmen Mandiri awal sebelum terlibat langsung pada pekerjaan nyata.${
      ctx.focusTopic?.trim() ? ` Fokus penugasan khusus: ${ctx.focusTopic.trim()}.` : ""
    }`,
    karakteristikMateri: `Materi esensial program PKL 6 bulan mencakup ${ctx.objectives.length} Tujuan Pembelajaran (${instObjs.length} TP teknis oleh Instruktur DUDI dan ${teachObjs.length} TP monitoring/refleksi/alur bisnis oleh Guru Pembimbing) dengan total ${ctx.objectives.reduce(
      (a, o) => a + o.indicators.length,
      0
    )} indikator observasi biner (0/1). Lingkup utama meliputi: ${
      uniqueCategories.length > 0
        ? uniqueCategories.slice(0, 8).join(", ")
        : tpListInline || ctx.concentration
    }.`,
    posisiKerja: jobTitleText,
    lintasDisiplin: profile.lintasDisiplin,
    praktikPedagogis: `Pembelajaran berbasis kontekstual pengalaman kerja nyata (experiential learning) selama 6 bulan dengan pendekatan Pembelajaran Mendalam (berkesadaran, bermakna, menggembirakan) melalui ${profile.pedagogiFocus} di ${ctx.dudiName}.`,
    lingkunganPembelajaran: `Dilaksanakan pada ${profile.lingkunganDesc} di ${ctx.dudiName}${
      ctx.dudiAddress ? ` (${ctx.dudiAddress})` : ""
    }, terintegrasi dengan budaya kerja profesional, target kualitas, etika komunikasi, keselamatan kerja (K3LH), serta ruang refleksi dan pelaporan bersama guru pembimbing.`,
    kemitraanPembelajaran: [
      `Instruktur Dunia Kerja (${ctx.instructorName} — ${ctx.dudiName}) sebagai mentor lapangan, pembimbing teknis harian, dan penilai TP observasi proses selama 6 bulan.`,
      `Guru Pembimbing PKL (${ctx.teacherName}${
        ctx.teacherNip ? `, NIP. ${ctx.teacherNip}` : ""
      } — ${ctx.schoolName}) sebagai fasilitator, pemantau logbook/kehadiran berkala, pembimbing laporan, dan penilai TP refleksi/presentasi alur bisnis.`,
      `Tim guru produktif konsentrasi ${ctx.concentration} dan rekan kerja di unit operasional ${ctx.dudiName}.`,
    ],
    pemanfaatanDigital: [
      ...profile.digitalTools,
      "Portal SIM-Nilai PKL SMK (Magic Link + PIN 6-digit) untuk pencatatan rubrik observasi biner 0/1 oleh instruktur secara cepat dari HP.",
    ],
    deskripsiPelaksanaan: `Perencanaan pembelajaran PKL berdurasi 6 bulan (24 minggu) ini dirancang untuk memfasilitasi murid mencapai ${
      ctx.objectives.length
    } Tujuan Pembelajaran (${instObjs.length} TP Instruktur DUDI dan ${teachObjs.length} TP Guru Pembimbing) secara terstruktur di ${ctx.dudiName}. Diawali Orientasi 8 JP pada Minggu 1 Bulan 1 mencakup bisnis proses, POS, K3LH, dan validasi Asesmen Mandiri (tahap Memahami); dilanjutkan keterlibatan bertahap sepanjang Bulan 1–5 pada tugas kerja nyata ${
      uniqueCategories.length > 0
        ? `(${uniqueCategories.slice(0, 4).join(", ")})`
        : ""
    } melalui asistensi, praktik terawasi, praktik mandiri, pengulangan indikator bernilai 0, dan monitoring tengah PKL (tahap Mengaplikasi); serta ditutup pada Bulan 5–6 dengan penelaahan Jurnal Refleksi, verifikasi logbook, penyusunan laporan observasi alur bisnis & peluang wirausaha, presentasi akhir, dan konsolidasi nilai sumatif (tahap Merefleksi).`,
    orientasiLokasi: `${ctx.dudiName}${ctx.dudiAddress ? ` — ${ctx.dudiAddress}` : ""}`,
    durasiOrientasi: "8 JP (Minggu 1 — Bulan 1)",
    rencanaEnamBulan,
    aktivitasMemahami: {
      judul: `Aktivitas 1: Orientasi 8 JP — Alur Bisnis, POS & K3LH di ${ctx.dudiName} (Bulan 1)`,
      prinsip: "Berkesadaran, Bermakna",
      langkah: [
        `Instruktur dunia kerja (${ctx.instructorName}) memperkenalkan struktur organisasi, alur bisnis, budaya kerja, dan tata tertib di ${ctx.dudiName}.`,
        `Instruktur menjelaskan Prosedur Operasional Standar (POS), standar mutu hasil kerja, serta ketentuan K3LH dan kerahasiaan data (NDA) untuk ruang lingkup: ${tpListInline || ctx.concentration}.`,
        "Murid bersama instruktur berdiskusi mengenai potensi kesalahan kerja umum, risiko keselamatan, serta cara pencegahannya.",
        "Murid mengamati demonstrasi tahapan kerja yang dicontohkan oleh instruktur atau staf senior sambil mencatat poin penting.",
        "Murid mengerjakan Asesmen Mandiri (kesiapan belajar) untuk memetakan pemahaman awal sebelum praktik langsung.",
        "Instruktur memvalidasi hasil Asesmen Mandiri; murid yang belum tuntas mendapatkan penjelasan/penguatan ulang sebelum masuk tahap Mengaplikasi.",
      ],
    },
    aktivitasMengaplikasi: {
      judul: `Aktivitas 2: Praktik Kerja Nyata & Penugasan Terawasi (${jobTitleText} · Bulan 1–5)`,
      prinsip: "Berkesadaran, Bermakna, Menggembirakan",
      langkah: applySteps,
    },
    aktivitasMerefleksi: {
      judul: "Aktivitas 3: Refleksi Pengalaman Kerja, Laporan & Presentasi Observasi (Bulan 5–6)",
      prinsip: "Berkesadaran, Bermakna, Menggembirakan",
      langkah: [
        "Murid menelaah kembali pengalaman kerja selama 6 bulan, capaian kompetensi teknis (hard skills), dan sikap kerja (soft skills) yang diperoleh di " + ctx.dudiName + ".",
        "Murid mengisi Jurnal Refleksi mengenai tantangan lapangan, solusi yang dilakukan, serta keterampilan yang perlu ditingkatkan.",
        "Instruktur dan Guru Pembimbing memfasilitasi diskusi umpan balik reflektif guna memperkuat kesiapan kerja dan kemandirian murid.",
        teachObjs.length > 0
          ? "Murid menyusun laporan hasil observasi alur bisnis, menganalisis peluang wirausaha relevan, dan mempresentasikannya di hadapan Guru Pembimbing PKL."
          : "Murid mendokumentasikan portofolio/hasil kerja non-rahasia sebagai bahan laporan akhir PKL.",
      ],
    },
    asesmenMandiri: selfItems,
    jurnalRefleksi: [
      `Apa hal yang akan kamu lakukan terlebih dahulu apabila menemukan instruksi kerja atau kondisi teknis yang kurang jelas saat bertugas di ${ctx.dudiName}?`,
      `Bagian mana dari tahapan pekerjaan (${uniqueCategories.slice(0, 3).join(", ") || ctx.concentration}) yang menurutmu sudah dikuasai dengan baik, dan apa buktinya?`,
      "Kendala atau kesalahan apa yang pernah kamu temui selama praktik, serta bagaimana umpan balik instruktur membantu memperbaikinya?",
      `Peluang usaha atau layanan mandiri apa di bidang ${ctx.concentration} yang dapat kamu pelajari dari alur bisnis ${ctx.dudiName}?`,
    ],
    jobSheet: {
      namaPekerjaan:
        ctx.focusTopic?.trim() ||
        primaryObjs[0]?.title.replace(/\.$/, "") ||
        `Praktik Kerja ${ctx.concentration} di ${ctx.dudiName}`,
      estimasiDurasi: "Menyesuaikan ritme penugasan DUDI (1–5 hari kerja / 180 menit)",
      ketentuanK3lh: profile.k3lh,
      langkahKerja: jobSteps,
    },
    strategiAsesmen: {
      awal: "Asesmen Mandiri (pemetaan kesiapan belajar Benar/Salah & tanya jawab awal POS/K3LH) sebelum murid menangani tugas kerja nyata.",
      proses: "Asesmen Formatif melalui observasi unjuk kerja harian oleh Instruktur DUDI (skor biner 0/1), lembar kerja (job sheet), jurnal kegiatan harian (logbook), dan jurnal refleksi.",
      akhir: `Asesmen Sumatif dari konsolidasi nilai observasi TP DUDI (Penugasan 1..n) dan TP Guru Pembimbing (logbook, laporan, presentasi alur bisnis & wirausaha) dengan batas KKM ${ctx.kkm}.`,
    },
    tindakLanjut: {
      kompetenTinggi: `Rentang 81–100 (Kompeten tanpa pengulangan): Diberikan penguatan, tantangan tugas kerja yang lebih kompleks di ${ctx.dudiName}, atau dilibatkan membantu pengecekan/peer review secara mandiri dengan supervisi.`,
      kompetenPengulangan: `Rentang ${ctx.kkm}–80 (Kompeten dengan pengulangan): Fokus latihan perbaikan pada indikator yang masih bernilai 0 dengan pendampingan terjadwal dari instruktur dunia kerja.`,
      belumKompeten: firstFailFollowUp,
    },
    objectives: ctx.objectives.map((o) => ({
      id: o.id,
      title: o.title,
      assessorRole: o.assessorRole,
      weight: o.weight,
      defaultFollowUp: o.defaultFollowUp ?? "",
      indicators: o.indicators.map((ind) => ({
        category: ind.category ?? null,
        description: ind.description,
      })),
    })),
    headmasterName: "",
    headmasterNip: "",
  };

  return { title: defaultTitle, content };
}

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

/**
 * Generator Modul Ajar berbasis Google Gemini API.
 * Tetap mengunci snapshot `objectives` dari database asli agar indikator 0/1
 * tidak pernah dikarang/diubah-ubah oleh AI.
 */
export async function generateTeachingModuleWithGemini(
  ctx: ModuleBuildContext
): Promise<{
  ok: boolean;
  title: string;
  content: TeachingModuleContent;
  modelUsed: string;
  warning?: string;
}> {
  const aiCfg = await getEffectiveAiConfig();
  const fallback = buildTemplateTeachingModule(ctx);

  if (!aiCfg.apiKey) {
    return {
      ok: false,
      title: fallback.title,
      content: fallback.content,
      modelUsed: "",
      warning:
        "API Key Gemini belum disetel. Admin dapat mengaturnya di menu API Key AI. Modul tidak digenerate lewat AI — gunakan mode Template Lokal atau setel API Key terlebih dahulu.",
    };
  }

  const tpBrief = ctx.objectives
    .map((o, i) => {
      const inds = o.indicators
        .map(
          (ind, j) =>
            `    ${j + 1}. ${ind.category ? `[${ind.category}] ` : ""}${ind.description}`
        )
        .join("\n");
      return `TP ${i + 1} (${o.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing"}, bobot ${o.weight}): ${o.title}\n${inds}`;
    })
    .join("\n\n");

  const prompt = `Anda adalah pakar kurikulum SMK Indonesia (Pusat Kurikulum dan Pembelajaran 2026).
Susun **Modul Perencanaan Pembelajaran Mendalam PKL (Durasi 6 Bulan / 24 Minggu)** berbahasa Indonesia formal, operasional, konkret, dan 100% spesifik untuk mitra dunia kerja berikut, mengacu pada *Panduan Mata Pelajaran Praktik Kerja Lapangan SMK Revisi 27 Agustus 2026* (Hal. 40, 51–63, 75–97, 118–125, 210–215).

DATA KONTEKS ASLI:
- Sekolah: ${ctx.schoolName}
- Guru Pembimbing: ${ctx.teacherName}${ctx.teacherNip ? ` (NIP. ${ctx.teacherNip})` : ""}
- Mitra DUDI: ${ctx.dudiName}${ctx.dudiAddress ? ` (${ctx.dudiAddress})` : ""}
- Instruktur DUDI: ${ctx.instructorName}
- Program Keahlian: ${ctx.programKeahlian}
- Konsentrasi Keahlian: ${ctx.concentration}
- Posisi/Job Title Murid: ${ctx.jobTitles.join(", ") || "Sesuai unit kerja DUDI"}
- Kelas / Semester: ${ctx.classSemester} (Fase F)
- Alokasi Waktu: ${ctx.duration} (Program PKL 6 Bulan · Orientasi 8 JP di Minggu 1)
- KKM Sekolah: ${ctx.kkm}
${ctx.customTitle ? `- Permintaan Judul: ${ctx.customTitle}` : ""}
${ctx.focusTopic ? `- Fokus / Catatan Khusus Guru: ${ctx.focusTopic}` : ""}

DAFTAR TUJUAN PEMBELAJARAN & INDIKATOR OBSERVASI (0/1) AKTUAL (CAKUP TP DUDI DAN TP GURU):
${tpBrief || "(Belum ada TP terdaftar — buatlah aktivitas 6 bulan sesuai konsentrasi keahlian dan karakteristik DUDI tersebut.)"}

ATURAN OUTPUT:
Kembalikan HANYA 1 objek JSON valid (tanpa teks pembuka/penutup) dengan kunci PERSIS berikut:
{
  "title": "string judul modul ringkas (maks 180 karakter)",
  "dimensiProfilLulusan": ["pilih 4-6 dari: Keimanan dan Ketakwaan terhadap Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi"],
  "kesiapanMurid": "string 2-3 kalimat",
  "karakteristikMateri": "string 2-3 kalimat",
  "posisiKerja": "string",
  "lintasDisiplin": ["3-4 mapel relevan"],
  "praktikPedagogis": "string",
  "lingkunganPembelajaran": "string",
  "kemitraanPembelajaran": ["3-4 poin"],
  "pemanfaatanDigital": ["3-5 poin"],
  "deskripsiPelaksanaan": "string 2 paragraf ringkas (durasi 6 bulan)",
  "orientasiLokasi": "string",
  "durasiOrientasi": "8 JP (Minggu 1 — Bulan 1)",
  "rencanaEnamBulan": [{"bulanKe":"Bulan 1 (Minggu 1–4)","fokusTahap":"...","keterkaitanTp":"...","kegiatanUtama":"...","targetBukti":"..."}],
  "aktivitasMemahami": {"judul":"string","prinsip":"Berkesadaran, Bermakna","langkah":["5-6 langkah"]},
  "aktivitasMengaplikasi": {"judul":"string","prinsip":"Berkesadaran, Bermakna, Menggembirakan","langkah":["6-8 langkah"]},
  "aktivitasMerefleksi": {"judul":"string","prinsip":"Berkesadaran, Bermakna, Menggembirakan","langkah":["3-5 langkah"]},
  "asesmenMandiri": [{"category":"string","statement":"pernyataan Benar/Salah","expectedAnswer":"Benar atau Salah"}],
  "jurnalRefleksi": ["4-5 pertanyaan refleksi terbuka"],
  "jobSheet": {"namaPekerjaan":"string","estimasiDurasi":"string","ketentuanK3lh":["3-5 poin"],"langkahKerja":[{"title":"string","instruction":"string"}]},
  "strategiAsesmen": {"awal":"string","proses":"string","akhir":"string"},
  "tindakLanjut": {"kompetenTinggi":"string (81-100)","kompetenPengulangan":"string (${ctx.kkm}-80)","belumKompeten":"string (< ${ctx.kkm})"}
}
Pastikan:
1. "rencanaEnamBulan" berisi tepat 6 item: "Bulan 1 (Minggu 1–4)" s.d. "Bulan 6 (Minggu 21–24)", mengaitkan baik TP Instruktur DUDI maupun TP Guru Pembimbing.
2. "asesmenMandiri" berisi 8 pernyataan (campuran 5-6 Benar dan 2-3 Salah sebagai pengecoh edukatif seperti contoh Panduan PKL Hal. 54 & 210).
3. "jobSheet.langkahKerja" berisi 5-6 tahapan nyata.
4. Jangan mengarang data pribadi rahasia; hindari tanda kutip ganda mentah di dalam nilai string.`;

  const primaryModel = aiCfg.model || DEFAULT_GEMINI_MODEL;
  const baseCandidates = [
    primaryModel,
    "gemini-3-flash-preview",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
  ];
  const modelCandidates = Array.from(new Set(baseCandidates));

  const requestBodyJsonOnly = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 12288,
      responseMimeType: "application/json",
    },
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55_000);
  let model = primaryModel;
  try {
    let res: Response | null = null;
    let rawText = "";
    let lastErrDetail = "";

    const tried = new Set<string>();
    const queue = [...modelCandidates];
    let didDiscoverExtras = false;
    let attemptCount = 0;

    while (queue.length > 0 && attemptCount < 5) {
      const nextModel = queue.shift()!;
      if (tried.has(nextModel)) continue;
      tried.add(nextModel);
      attemptCount++;
      model = nextModel;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(aiCfg.apiKey)}`;

      // Gunakan JSON mode ringan terlebih dahulu (lebih cepat & tidak memicu 503 grammar compiler pada skema besar);
      // jika 400 terkait MIME, coba body dengan responseSchema.
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBodyJsonOnly,
        signal: controller.signal,
        cache: "no-store",
      });
      rawText = await res.text();
      if (res.ok) break;

      let detail = `HTTP ${res.status}`;
      try {
        const j = JSON.parse(rawText);
        if (j?.error?.message) detail = `HTTP ${res.status}: ${j.error.message}`;
      } catch {
        // ignore
      }
      lastErrDetail = detail;

      // Bila 401/403 (API key tidak valid/diblokir), hentikan segera
      if (res.status === 401 || res.status === 403) {
        break;
      }

      // Bila 503 sesaat pada percobaan pertama primaryModel, tunggu 1,2 dtk lalu coba ulang 1x
      if (res.status === 503 && attemptCount === 1) {
        await new Promise((r) => setTimeout(r, 1200));
        const retryRes = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestBodyJsonOnly,
          signal: controller.signal,
          cache: "no-store",
        });
        const retryText = await retryRes.text();
        if (retryRes.ok) {
          res = retryRes;
          rawText = retryText;
          break;
        }
      }

      // Bila gagal 404/503/429/500, perkaya antrean failover dari daftar model aktif kunci API ini
      if ([503, 429, 404, 500].includes(res.status)) {
        if (!didDiscoverExtras) {
          didDiscoverExtras = true;
          const discovered = await fetchCompatibleGeminiModels(aiCfg.apiKey).catch(
            () => ({ ok: false, models: [] })
          );
          if (discovered.ok) {
            for (const dm of discovered.models.slice(0, 6)) {
              if (!tried.has(dm.id) && !queue.includes(dm.id)) {
                queue.push(dm.id);
              }
            }
          }
        }
        continue;
      }
      break;
    }

    if (!res || !res.ok) {
      return {
        ok: false,
        title: fallback.title,
        content: fallback.content,
        modelUsed: model,
        warning: `Gagal memanggil Gemini (${redactSecret(
          lastErrDetail || "HTTP error",
          aiCfg.apiKey
        )}). Sistem menyediakan draf dari Template Lokal 2026 sebagai cadangan.`,
      };
    }

    const parsedOuter = JSON.parse(rawText) as {
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const firstCandidate = parsedOuter.candidates?.[0];
    const modelText =
      firstCandidate?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    if (!modelText) {
      return {
        ok: false,
        title: fallback.title,
        content: fallback.content,
        modelUsed: model,
        warning:
          "Respons Gemini kosong. Sistem menyediakan draf dari Template Lokal 2026 sebagai cadangan.",
      };
    }

    if (firstCandidate?.finishReason === "MAX_TOKENS") {
      return {
        ok: false,
        title: fallback.title,
        content: fallback.content,
        modelUsed: model,
        warning:
          "Respons AI Gemini melebihi batas panjang token (MAX_TOKENS). Draf cadangan Template Lokal 2026 digunakan — coba pilih lebih sedikit TP atau gunakan model gemini-3-flash-preview.",
      };
    }

    const rawObj = JSON.parse(extractJsonObject(modelText)) as Record<
      string,
      unknown
    >;

    // Helper clamp aman agar kalimat AI yang sedikit melebihi batas karakter Zod tidak membuang seluruh draf
    const clampStr = (v: unknown, fb: string, max: number, min = 1): string => {
      if (typeof v !== "string") return fb;
      const t = v.trim();
      return t.length >= min ? t.slice(0, max) : fb;
    };
    const clampArr = (
      v: unknown,
      fb: string[],
      maxItems: number,
      maxChars: number,
      minChars = 3,
      minItems = 1
    ): string[] => {
      if (!Array.isArray(v)) return fb;
      const cleaned = v
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "").trim().slice(0, maxChars))
        .filter((x) => x.length >= minChars)
        .slice(0, maxItems);
      return cleaned.length >= minItems ? cleaned : fb;
    };
    const clampPhase = (
      v: unknown,
      fb: TeachingModuleContent["aktivitasMemahami"],
      maxSteps: number
    ) => {
      const obj = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
      return {
        judul: clampStr(obj.judul, fb.judul, 200, 2),
        prinsip: clampStr(obj.prinsip, fb.prinsip, 160, 2),
        langkah: clampArr(obj.langkah, fb.langkah, maxSteps, 500, 3, 1),
      };
    };
    const rawJob =
      rawObj.jobSheet && typeof rawObj.jobSheet === "object"
        ? (rawObj.jobSheet as Record<string, unknown>)
        : {};
    const rawStrat =
      rawObj.strategiAsesmen && typeof rawObj.strategiAsesmen === "object"
        ? (rawObj.strategiAsesmen as Record<string, unknown>)
        : {};
    const rawFollow =
      rawObj.tindakLanjut && typeof rawObj.tindakLanjut === "object"
        ? (rawObj.tindakLanjut as Record<string, unknown>)
        : {};
    const clampedMandiri = Array.isArray(rawObj.asesmenMandiri)
      ? rawObj.asesmenMandiri
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((item) => ({
            category: clampStr(item.category, "Umum", 120, 0),
            statement: clampStr(item.statement, "", 400, 3),
            expectedAnswer:
              item.expectedAnswer === "Salah" ? ("Salah" as const) : ("Benar" as const),
          }))
          .filter((item) => item.statement.length >= 3)
          .slice(0, 15)
      : [];
    const clampedJobSteps = Array.isArray(rawJob.langkahKerja)
      ? rawJob.langkahKerja
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((st) => ({
            title: clampStr(st.title, "", 160, 2),
            instruction: clampStr(st.instruction, "", 500, 3),
          }))
          .filter((st) => st.title.length >= 2 && st.instruction.length >= 3)
          .slice(0, 12)
      : [];
    const clampedSixMonths = Array.isArray(rawObj.rencanaEnamBulan)
      ? rawObj.rencanaEnamBulan
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((m, idx) => ({
            bulanKe: clampStr(m.bulanKe, `Bulan ${idx + 1}`, 80, 2),
            fokusTahap: clampStr(m.fokusTahap, "", 200, 3),
            keterkaitanTp: clampStr(m.keterkaitanTp, "", 500, 0),
            kegiatanUtama: clampStr(m.kegiatanUtama, "", 700, 5),
            targetBukti: clampStr(m.targetBukti, "", 400, 0),
          }))
          .filter((m) => m.fokusTahap.length >= 3 && m.kegiatanUtama.length >= 5)
          .slice(0, 12)
      : [];

    // Merge aman dengan fallback agar field opsional tetap valid, dan KUNCI snapshot `objectives` asli DB!
    const merged = {
      dimensiProfilLulusan: clampArr(
        rawObj.dimensiProfilLulusan,
        fallback.content.dimensiProfilLulusan,
        8,
        120,
        2,
        1
      ),
      kesiapanMurid: clampStr(rawObj.kesiapanMurid, fallback.content.kesiapanMurid, 1200, 5),
      karakteristikMateri: clampStr(
        rawObj.karakteristikMateri,
        fallback.content.karakteristikMateri,
        1200,
        5
      ),
      posisiKerja: clampStr(rawObj.posisiKerja, fallback.content.posisiKerja, 240, 0),
      lintasDisiplin: clampArr(
        rawObj.lintasDisiplin,
        fallback.content.lintasDisiplin,
        10,
        200,
        2,
        0
      ),
      praktikPedagogis: clampStr(
        rawObj.praktikPedagogis,
        fallback.content.praktikPedagogis,
        1500,
        5
      ),
      lingkunganPembelajaran: clampStr(
        rawObj.lingkunganPembelajaran,
        fallback.content.lingkunganPembelajaran,
        1200,
        5
      ),
      kemitraanPembelajaran: clampArr(
        rawObj.kemitraanPembelajaran,
        fallback.content.kemitraanPembelajaran,
        10,
        300,
        3,
        1
      ),
      pemanfaatanDigital: clampArr(
        rawObj.pemanfaatanDigital,
        fallback.content.pemanfaatanDigital,
        10,
        300,
        3,
        1
      ),
      deskripsiPelaksanaan: clampStr(
        rawObj.deskripsiPelaksanaan,
        fallback.content.deskripsiPelaksanaan,
        2500,
        10
      ),
      orientasiLokasi: clampStr(
        rawObj.orientasiLokasi,
        fallback.content.orientasiLokasi,
        200,
        1
      ),
      durasiOrientasi: clampStr(
        rawObj.durasiOrientasi,
        fallback.content.durasiOrientasi ?? "8 JP (Minggu 1 — Bulan 1)",
        120,
        2
      ),
      rencanaEnamBulan:
        clampedSixMonths.length >= 4
          ? clampedSixMonths
          : fallback.content.rencanaEnamBulan,
      aktivitasMemahami: clampPhase(
        rawObj.aktivitasMemahami,
        fallback.content.aktivitasMemahami,
        15
      ),
      aktivitasMengaplikasi: clampPhase(
        rawObj.aktivitasMengaplikasi,
        fallback.content.aktivitasMengaplikasi,
        15
      ),
      aktivitasMerefleksi: clampPhase(
        rawObj.aktivitasMerefleksi,
        fallback.content.aktivitasMerefleksi,
        12
      ),
      asesmenMandiri:
        clampedMandiri.length > 0 ? clampedMandiri : fallback.content.asesmenMandiri,
      jurnalRefleksi: clampArr(
        rawObj.jurnalRefleksi,
        fallback.content.jurnalRefleksi,
        10,
        400,
        5,
        1
      ),
      jobSheet: {
        namaPekerjaan: clampStr(
          rawJob.namaPekerjaan,
          fallback.content.jobSheet.namaPekerjaan,
          240,
          3
        ),
        estimasiDurasi: clampStr(
          rawJob.estimasiDurasi,
          fallback.content.jobSheet.estimasiDurasi,
          120,
          1
        ),
        ketentuanK3lh: clampArr(
          rawJob.ketentuanK3lh,
          fallback.content.jobSheet.ketentuanK3lh,
          10,
          300,
          3,
          1
        ),
        langkahKerja:
          clampedJobSteps.length > 0
            ? clampedJobSteps
            : fallback.content.jobSheet.langkahKerja,
      },
      strategiAsesmen: {
        awal: clampStr(rawStrat.awal, fallback.content.strategiAsesmen.awal, 600, 5),
        proses: clampStr(rawStrat.proses, fallback.content.strategiAsesmen.proses, 600, 5),
        akhir: clampStr(rawStrat.akhir, fallback.content.strategiAsesmen.akhir, 600, 5),
      },
      tindakLanjut: {
        kompetenTinggi: clampStr(
          rawFollow.kompetenTinggi,
          fallback.content.tindakLanjut.kompetenTinggi,
          600,
          5
        ),
        kompetenPengulangan: clampStr(
          rawFollow.kompetenPengulangan,
          fallback.content.tindakLanjut.kompetenPengulangan,
          600,
          5
        ),
        belumKompeten: clampStr(
          rawFollow.belumKompeten,
          fallback.content.tindakLanjut.belumKompeten,
          600,
          5
        ),
      },
      objectives: fallback.content.objectives,
      headmasterName: "",
      headmasterNip: "",
    };
    const validated = teachingModuleContentSchema.safeParse(merged);
    if (!validated.success) {
      return {
        ok: false,
        title: fallback.title,
        content: fallback.content,
        modelUsed: model,
        warning: `Format JSON dari Gemini kurang lengkap (${validated.error.issues[0]?.path.join(".")}: ${validated.error.issues[0]?.message}). Draf cadangan Template Lokal 2026 digunakan.`,
      };
    }

    const aiTitle =
      typeof rawObj.title === "string" && rawObj.title.trim().length >= 5
        ? rawObj.title.trim().slice(0, 210)
        : fallback.title;

    return {
      ok: true,
      title: ctx.customTitle?.trim() || aiTitle,
      content: validated.data,
      modelUsed: model,
    };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Timeout 55 detik saat menunggu respons Gemini."
          : err.message
        : "Kesalahan jaringan saat memanggil Gemini.";
    return {
      ok: false,
      title: fallback.title,
      content: fallback.content,
      modelUsed: model,
      warning: `${redactSecret(msg, aiCfg.apiKey)} Draf cadangan Template Lokal 2026 digunakan.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Membangun dokumen Microsoft Word (.doc berbasis HTML Word-friendly) yang aman dari XSS
 * untuk memudahkan guru mengedit lebih lanjut secara offline.
 */
export function buildModuleWordHtml(params: {
  title: string;
  schoolName: string;
  schoolAddress: string;
  teacherName: string;
  teacherNip: string;
  dudiName: string;
  dudiAddress: string;
  instructorName: string;
  programKeahlian: string;
  concentration: string;
  phase: string;
  classSemester: string;
  duration: string;
  academicYear: string;
  cityName: string;
  kkm: number;
  content: TeachingModuleContent;
  printedDateLabel: string;
}): string {
  const e = escapeHtml;
  const c = params.content;
  const li = (items: string[]) =>
    items.map((x) => `<li>${e(x)}</li>`).join("");

  const instObjectives = c.objectives.filter((o) => o.assessorRole === "INSTRUCTOR");
  const teachObjectives = c.objectives.filter((o) => o.assessorRole === "TEACHER");

  const profilChecksHtml = PROFIL_LULUSAN_OPTIONS.map((dim) => {
    const checked = c.dimensiProfilLulusan.some(
      (d) => d.trim().toLowerCase() === dim.toLowerCase()
    );
    return `<td style="width:25%;border:1px solid #444;padding:4pt 6pt;font-size:9pt">${
      checked ? "&#9745;" : "&#9744;"
    } ${e(dim)}</td>`;
  });
  const profilRowsHtml = `<tr>${profilChecksHtml.slice(0, 4).join("")}</tr><tr>${profilChecksHtml
    .slice(4, 8)
    .join("")}</tr>`;

  const sixMonthHtml =
    c.rencanaEnamBulan && c.rencanaEnamBulan.length > 0
      ? `<h3>8. Matriks Program Pembelajaran PKL 6 Bulan (24 Minggu)</h3>
      <table>
        <thead><tr><th style="width:105px">Periode</th><th style="width:130px">Tahap / Fokus</th><th style="width:135px">Keterkaitan TP</th><th>Kegiatan Utama di DUDI &amp; Sekolah</th><th style="width:125px">Target Bukti</th></tr></thead>
        <tbody>
          ${c.rencanaEnamBulan
            .map(
              (m) =>
                `<tr><td><strong>${e(m.bulanKe)}</strong></td><td>${e(m.fokusTahap)}</td><td>${e(m.keterkaitanTp || "-")}</td><td>${e(m.kegiatanUtama)}</td><td>${e(m.targetBukti || "-")}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : "";

  const tpHtml = c.objectives
    .map(
      (o, i) => `
      <h4>TP ${i + 1} (${o.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing"} · Bobot ${o.weight})</h4>
      <p><strong>${e(o.title)}</strong></p>
      <table>
        <thead><tr><th style="width:36px">No</th><th>Komponen / Indikator Ketercapaian</th><th style="width:55px">Tidak (0)</th><th style="width:55px">Ya (1)</th><th style="width:140px">Catatan</th></tr></thead>
        <tbody>
          ${o.indicators
            .map(
              (ind, j) =>
                `<tr><td style="text-align:center">${j + 1}.</td><td>${ind.category ? `<strong>[${e(ind.category)}]</strong> ` : ""}${e(ind.description)}</td><td></td><td></td><td></td></tr>`
            )
            .join("")}
          <tr><td colspan="2" style="text-align:right"><strong>JUMLAH SKOR (Maks. ${o.indicators.length})</strong></td><td></td><td></td><td>Nilai = (Skor/${o.indicators.length})×100</td></tr>
        </tbody>
      </table>`
    )
    .join("");

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
<meta charset="utf-8" />
<title>${e(params.title)}</title>
<style>
  @page { size: A4 portrait; margin: 1.5cm; }
  body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; line-height: 1.4; color: #111; }
  h1 { font-size: 14pt; text-align: center; text-transform: uppercase; margin: 6pt 0 2pt; }
  h2 { font-size: 11.5pt; background: #eef4f7; border-left: 3pt solid #075985; padding: 3pt 6pt; margin: 12pt 0 6pt; }
  h3 { font-size: 10.5pt; margin: 8pt 0 3pt; }
  h4 { font-size: 10pt; margin: 8pt 0 2pt; }
  .kop { text-align: center; border-bottom: 2pt solid #111; padding-bottom: 6pt; margin-bottom: 10pt; }
  table { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; font-size: 9.5pt; }
  th, td { border: 1px solid #222; padding: 4pt 6pt; vertical-align: top; }
  th { background: #eef2f5; }
  .meta td { border: none; padding: 2pt 4pt; }
  .ttd td { border: none; text-align: center; padding-top: 12pt; }
  ol, ul { margin: 3pt 0 6pt 18pt; padding: 0; }
  li { margin-bottom: 2pt; }
</style>
</head>
<body>
  <div class="kop">
    <div style="font-size:12pt;font-weight:bold;text-transform:uppercase">${e(params.schoolName)}</div>
    ${params.schoolAddress ? `<div style="font-size:9pt">${e(params.schoolAddress)}</div>` : ""}
  </div>
  <h1>${e(params.title)}</h1>
  <p style="text-align:center;font-size:9.5pt;margin-top:0">Modul Perencanaan Pembelajaran Mendalam PKL · Tahun Ajaran ${e(params.academicYear)}</p>

  <table class="meta">
    <tr><td style="width:180px"><strong>Program Keahlian</strong></td><td>: ${e(params.programKeahlian)}</td></tr>
    <tr><td><strong>Konsentrasi Keahlian</strong></td><td>: ${e(params.concentration)}</td></tr>
    <tr><td><strong>Mata Pelajaran / Fase</strong></td><td>: Praktik Kerja Lapangan (PKL) / Fase ${e(params.phase)}</td></tr>
    <tr><td><strong>Kelas / Semester</strong></td><td>: ${e(params.classSemester)}</td></tr>
    <tr><td><strong>Alokasi Waktu</strong></td><td>: ${e(params.duration)}</td></tr>
    <tr><td><strong>Mitra Dunia Kerja (DUDI)</strong></td><td>: ${e(params.dudiName)}${params.dudiAddress ? ` — ${e(params.dudiAddress)}` : ""}</td></tr>
    <tr><td><strong>Posisi / Job Title</strong></td><td>: ${e(c.posisiKerja || "-")}</td></tr>
    <tr><td><strong>Instruktur Dunia Kerja</strong></td><td>: ${e(params.instructorName)}</td></tr>
    <tr><td><strong>Guru Pembimbing PKL</strong></td><td>: ${e(params.teacherName)}${params.teacherNip ? ` (NIP. ${e(params.teacherNip)})` : ""}</td></tr>
  </table>

  <h2>A. Identifikasi (Hal. 51 &amp; 75–77)</h2>
  <h3>1. Kesiapan Murid</h3>
  <p>${e(c.kesiapanMurid)}</p>
  <h3>2. Karakteristik Materi Pelajaran</h3>
  <p>${e(c.karakteristikMateri)}</p>
  <h3>3. Dimensi Profil Lulusan</h3>
  <table><tbody>${profilRowsHtml}</tbody></table>

  <h2>B. Desain Pembelajaran (Hal. 51–53 &amp; 77)</h2>
  <h3>1. Tujuan Pembelajaran (${instObjectives.length} TP DUDI + ${teachObjectives.length} TP Guru)</h3>
  <table>
    <thead><tr><th style="width:34px">No</th><th style="width:120px">Penilai</th><th>Rumusan Tujuan Pembelajaran</th><th style="width:65px">Indikator</th><th style="width:50px">Bobot</th></tr></thead>
    <tbody>
      ${
        c.objectives.length > 0
          ? c.objectives
              .map(
                (o, i) =>
                  `<tr><td style="text-align:center">${i + 1}.</td><td><strong>${
                    o.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing"
                  }</strong></td><td>${e(o.title)}</td><td style="text-align:center">${
                    o.indicators.length
                  }</td><td style="text-align:center">${o.weight}</td></tr>`
              )
              .join("")
          : `<tr><td colspan="5">Sesuai kesepakatan unit kerja DUDI.</td></tr>`
      }
    </tbody>
  </table>
  ${c.lintasDisiplin.length > 0 ? `<h3>2. Lintas Disiplin Ilmu</h3><ul>${li(c.lintasDisiplin)}</ul>` : ""}
  <h3>3. Praktik Pedagogis</h3>
  <p>${e(c.praktikPedagogis)}</p>
  <h3>4. Lingkungan Pembelajaran</h3>
  <p>${e(c.lingkunganPembelajaran)}</p>
  <h3>5. Kemitraan Pembelajaran</h3>
  <ul>${li(c.kemitraanPembelajaran)}</ul>
  <h3>6. Pemanfaatan Digital</h3>
  <ul>${li(c.pemanfaatanDigital)}</ul>
  <h3>7. Deskripsi Pelaksanaan Pembelajaran (6 Bulan)</h3>
  <p>${e(c.deskripsiPelaksanaan).replace(/\n+/g, "</p><p>")}</p>
  ${sixMonthHtml}

  <h2>C. Langkah-langkah Pembelajaran (Lokasi: ${e(c.orientasiLokasi)} · Orientasi: ${e(c.durasiOrientasi || "8 JP (Minggu 1 — Bulan 1)")})</h2>
  <table>
    <thead><tr><th style="width:170px">Pengalaman &amp; Prinsip</th><th>Aktivitas Pembelajaran</th></tr></thead>
    <tbody>
      <tr>
        <td><strong>1. Memahami</strong><br/><em>(${e(c.aktivitasMemahami.prinsip)})</em><br/><br/>${e(c.aktivitasMemahami.judul)}</td>
        <td><ol>${li(c.aktivitasMemahami.langkah)}</ol></td>
      </tr>
      <tr>
        <td><strong>2. Mengaplikasi</strong><br/><em>(${e(c.aktivitasMengaplikasi.prinsip)})</em><br/><br/>${e(c.aktivitasMengaplikasi.judul)}</td>
        <td><ol>${li(c.aktivitasMengaplikasi.langkah)}</ol></td>
      </tr>
      <tr>
        <td><strong>3. Merefleksi</strong><br/><em>(${e(c.aktivitasMerefleksi.prinsip)})</em><br/><br/>${e(c.aktivitasMerefleksi.judul)}</td>
        <td><ol>${li(c.aktivitasMerefleksi.langkah)}</ol></td>
      </tr>
    </tbody>
  </table>

  <h2>D. Strategi Asesmen &amp; Tindak Lanjut (KKM: ${params.kkm})</h2>
  <ul>
    <li><strong>Asesmen Awal (Mandiri):</strong> ${e(c.strategiAsesmen.awal)}</li>
    <li><strong>Asesmen Proses (Formatif):</strong> ${e(c.strategiAsesmen.proses)}</li>
    <li><strong>Asesmen Akhir (Sumatif):</strong> ${e(c.strategiAsesmen.akhir)}</li>
  </ul>
  <table>
    <thead><tr><th style="width:150px">Kategori Capaian</th><th>Rencana Tindak Lanjut</th></tr></thead>
    <tbody>
      <tr><td><strong>Kompeten (81–100)</strong></td><td>${e(c.tindakLanjut.kompetenTinggi)}</td></tr>
      <tr><td><strong>Kompeten (${params.kkm}–80)</strong></td><td>${e(c.tindakLanjut.kompetenPengulangan)}</td></tr>
      <tr><td><strong>Belum Kompeten (&lt; ${params.kkm})</strong></td><td>${e(c.tindakLanjut.belumKompeten)}</td></tr>
    </tbody>
  </table>

  <h2>Lampiran 1. Asesmen Mandiri / Kesiapan Belajar (Hal. 54 &amp; 210)</h2>
  <p><em>Berilah tanda centang (✓) pada kolom Benar atau Salah sesuai pemahaman Anda saat ini.</em></p>
  <table>
    <thead><tr><th style="width:36px">No</th><th>Pernyataan</th><th style="width:55px">Benar</th><th style="width:55px">Salah</th><th style="width:65px">Kunci*</th></tr></thead>
    <tbody>
      ${c.asesmenMandiri
        .map(
          (a, i) =>
            `<tr><td style="text-align:center">${i + 1}.</td><td>${a.category ? `<strong>[${e(a.category)}]</strong> ` : ""}${e(a.statement)}</td><td></td><td></td><td style="text-align:center">${e(a.expectedAnswer)}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>
  <p style="font-size:8.5pt"><em>*Hapus kolom Kunci sebelum dibagikan ke murid.</em></p>

  <h2>Lampiran 2. Lembar Kerja Murid / Job Sheet (Hal. 57, 86 &amp; 212)</h2>
  <p><strong>Nama Pekerjaan:</strong> ${e(c.jobSheet.namaPekerjaan)} &nbsp;|&nbsp; <strong>Estimasi Durasi:</strong> ${e(c.jobSheet.estimasiDurasi)}</p>
  <p><strong>Ketentuan K3LH Wajib:</strong></p>
  <ol>${li(c.jobSheet.ketentuanK3lh)}</ol>
  <table>
    <thead><tr><th style="width:36px">No</th><th style="width:170px">Tahapan Kerja</th><th>Panduan Isian / Bukti Hasil Kerja Murid</th></tr></thead>
    <tbody>
      ${c.jobSheet.langkahKerja
        .map(
          (s, i) =>
            `<tr><td style="text-align:center">${i + 1}.</td><td><strong>${e(s.title)}</strong></td><td>${e(s.instruction)}<br/><br/>&nbsp;</td></tr>`
        )
        .join("")}
    </tbody>
  </table>

  <h2>Lampiran 3. Jurnal Refleksi Murid (Hal. 56)</h2>
  <ol>${c.jurnalRefleksi.map((q) => `<li>${e(q)}<br/><span style="color:#666">........................................................................................................................................</span></li>`).join("")}</ol>

  ${c.objectives.length > 0 ? `<h2>Lampiran 4. Instrumen Observasi Skor Biner 0/1 (Hal. 58–63 &amp; 90–97)</h2>${tpHtml}` : ""}

  <p style="text-align:right;margin-top:20pt">${e(params.cityName)}, ${e(params.printedDateLabel)}</p>
  <table class="ttd">
    <tr>
      <td>Guru Pembimbing PKL<br/><br/><br/><br/><strong><u>${e(params.teacherName)}</u></strong>${params.teacherNip ? `<br/>NIP. ${e(params.teacherNip)}` : ""}</td>
      <td>Instruktur Dunia Kerja<br/><span style="font-size:9pt">${e(params.dudiName)}</span><br/><br/><br/><strong><u>${e(params.instructorName)}</u></strong></td>
    </tr>
    ${
      c.headmasterName
        ? `<tr><td colspan="2" style="padding-top:18pt">Mengetahui,<br/>Kepala ${e(params.schoolName)}<br/><br/><br/><br/><strong><u>${e(c.headmasterName)}</u></strong>${c.headmasterNip ? `<br/>NIP. ${e(c.headmasterNip)}` : ""}</td></tr>`
        : ""
    }
  </table>
</body>
</html>`;
}
