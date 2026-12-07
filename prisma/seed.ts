import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { encryptPin } from "../src/lib/auth";
import { RUBRIC_PRESETS } from "../src/lib/presets";
import {
  calculateTaskScore,
  DEFAULT_SCORING_CONFIG,
  evaluatePredicate,
  generateDefaultFollowUp,
} from "../src/lib/scoring";

const prisma = new PrismaClient();

async function createObjectiveWithIndicators(params: {
  teacherId: string;
  dudiId?: string | null;
  templateGroup: string;
  concentration: string;
  title: string;
  description: string;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  defaultFollowUp: string;
  weight: number;
  orderIndex: number;
  indicators: Array<{ category?: string; description: string }>;
}) {
  return prisma.learningObjective.create({
    data: {
      teacherId: params.teacherId,
      dudiId: params.dudiId ?? null,
      templateGroup: params.templateGroup,
      concentration: params.concentration,
      title: params.title,
      description: params.description,
      assessorRole: params.assessorRole,
      defaultFollowUp: params.defaultFollowUp,
      weight: params.weight,
      orderIndex: params.orderIndex,
      indicators: {
        create: params.indicators.map((ind, idx) => ({
          category: ind.category ?? null,
          description: ind.description,
          orderIndex: idx + 1,
        })),
      },
    },
    include: {
      indicators: { orderBy: { orderIndex: "asc" } },
    },
  });
}

async function seedAssessment(params: {
  studentId: string;
  placementId?: string | null;
  learningObjective: {
    id: string;
    assessorRole: string;
    defaultFollowUp: string | null;
    indicators: Array<{ id: string; orderIndex: number }>;
  };
  taskNumber: number;
  assessedAt: Date;
  zeroOrderIndexes: number[];
  notes?: string;
  followUpOverride?: string;
}) {
  const detailsData = params.learningObjective.indicators.map((ind) => ({
    indicatorId: ind.id,
    value: params.zeroOrderIndexes.includes(ind.orderIndex) ? 0 : 1,
  }));

  const score = calculateTaskScore(
    detailsData.map((d) => d.value),
    DEFAULT_SCORING_CONFIG.roundingMode
  );
  const evalResult = evaluatePredicate(score, DEFAULT_SCORING_CONFIG);
  const role =
    params.learningObjective.assessorRole === "TEACHER"
      ? "TEACHER"
      : "INSTRUCTOR";
  const followUp =
    params.followUpOverride ??
    generateDefaultFollowUp(
      score,
      DEFAULT_SCORING_CONFIG,
      params.learningObjective.defaultFollowUp,
      role
    );

  return prisma.assessment.create({
    data: {
      studentId: params.studentId,
      placementId: params.placementId ?? null,
      learningObjectiveId: params.learningObjective.id,
      taskNumber: params.taskNumber,
      assessedAt: params.assessedAt,
      score,
      predicate: evalResult.predicate,
      notes: params.notes ?? null,
      followUpRecommendation: followUp,
      assessedByRole: role,
      details: {
        create: detailsData,
      },
    },
  });
}

async function main() {
  console.log("Seeding SIM-Nilai PKL SMK database (PIN encrypted at rest)...");

  await prisma.auditLog.deleteMany();
  await prisma.assessmentDetail.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.attendanceAndFinalNote.deleteMany();
  await prisma.placement.deleteMany();
  await prisma.indicator.deleteMany();
  await prisma.learningObjective.deleteMany();
  await prisma.student.deleteMany();
  await prisma.dudiPartner.deleteMany();
  await prisma.assessmentConfig.deleteMany();
  await prisma.teacher.deleteMany();

  // 0. Akun Admin Sekolah
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.teacher.create({
    data: {
      name: "Dra. Sri Wahyuni, M.Pd.",
      nip: "197608192005012006",
      email: "admin@smk.sch.id",
      passwordHash: adminHash,
      role: "ADMIN",
      isActive: true,
      sessionVersion: 1,
      schoolName: "SMK Negeri 1 Nusantara",
      schoolAddress: "Jl. Pendidikan Vokasi No. 45, Jakarta Selatan",
      assessmentConfig: {
        create: {
          minPassingScore: 70,
          followUpThreshold: null,
          predicateMode: "KOMPETEN_BK",
          aggregationMode: "AVERAGE",
          roundingMode: "ONE_DECIMAL",
          academicYear: "2025/2026",
          cityName: "Jakarta",
        },
      },
    },
  });

  // 1. Guru Pembimbing demo
  const passwordHash = await bcrypt.hash("guru123", 10);
  const teacher = await prisma.teacher.create({
    data: {
      name: "Budi Santoso, S.Pd., M.Pd.",
      nip: "198205142009031004",
      email: "guru@smk.sch.id",
      passwordHash,
      role: "TEACHER",
      isActive: true,
      sessionVersion: 1,
      schoolName: "SMK Negeri 1 Nusantara",
      schoolAddress: "Jl. Pendidikan Vokasi No. 45, Jakarta Selatan",
      assessmentConfig: {
        create: {
          minPassingScore: 70,
          followUpThreshold: null,
          predicateMode: "KOMPETEN_BK",
          aggregationMode: "AVERAGE",
          roundingMode: "ONE_DECIMAL",
          academicYear: "2025/2026",
          cityName: "Jakarta",
        },
      },
    },
  });

  // 2. DUDI Mitra demo (PIN "123456" encrypted at rest with AES-256-GCM)
  const dudiApotek = await prisma.dudiPartner.create({
    data: {
      teacherId: teacher.id,
      name: "Apotek Saras Farma",
      address: "Jl. Kesehatan Raya No. 18, Kebayoran Baru, Jakarta Selatan",
      instructorName: "apt. Rina Wulandari, S.Farm.",
      instructorContact: "081234567890",
      concentration: RUBRIC_PRESETS.FARMASI_2026.concentration,
      accessToken: "apotek-saras-farma-2026",
      pinCode: encryptPin("123456"),
      pinVersion: 1,
    },
  });

  const dudiKlinik = await prisma.dudiPartner.create({
    data: {
      teacherId: teacher.id,
      name: "Klinik & Apotek Medika Nusantara",
      address: "Jl. Fatmawati No. 88, Cilandak, Jakarta Selatan",
      instructorName: "apt. Hendri Saputra, M.Farm.",
      instructorContact: "081298765432",
      concentration: RUBRIC_PRESETS.FARMASI_2026.concentration,
      accessToken: "klinik-medika-nusantara-2026",
      pinCode: encryptPin("123456"),
      pinVersion: 1,
    },
  });

  const dudiBengkel = await prisma.dudiPartner.create({
    data: {
      teacherId: teacher.id,
      name: "Bengkel Resmi Mitra Utama Motor",
      address: "Jl. Raya Pasar Minggu Km. 17, Jakarta Selatan",
      instructorName: "Hendra Wijaya, S.T.",
      instructorContact: "081355577788",
      concentration: RUBRIC_PRESETS.TSM_2026.concentration,
      accessToken: "bengkel-mitra-motor-2026",
      pinCode: encryptPin("123456"),
      pinVersion: 1,
    },
  });

  // 3. Preset Rubrik Farmasi (Hal. 58-63) & TSM (Hal. 90-97)
  const farmasiPreset = RUBRIC_PRESETS.FARMASI_2026;
  const tsmPreset = RUBRIC_PRESETS.TSM_2026;

  const [
    farmasiResepSpec,
    farmasiFarmakologiSpec,
    farmasiSwamedikasiSpec,
    farmasiAdminSpec,
    farmasiGuruDisiplinSpec,
    farmasiGuruPresentasiSpec,
  ] = farmasiPreset.objectives;

  const tpApotekResep = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiApotek.id,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiResepSpec.title,
    description: farmasiResepSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: farmasiResepSpec.defaultFollowUp,
    weight: 2,
    orderIndex: 1,
    indicators: farmasiResepSpec.indicators,
  });

  const tpApotekAdmin = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiApotek.id,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiAdminSpec.title,
    description: farmasiAdminSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: farmasiAdminSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 2,
    indicators: farmasiAdminSpec.indicators,
  });

  const tpKlinikFarmakologi = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiKlinik.id,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiFarmakologiSpec.title,
    description: farmasiFarmakologiSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: farmasiFarmakologiSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 1,
    indicators: farmasiFarmakologiSpec.indicators,
  });

  const tpKlinikSwamedikasi = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiKlinik.id,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiSwamedikasiSpec.title,
    description: farmasiSwamedikasiSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: farmasiSwamedikasiSpec.defaultFollowUp,
    weight: 1.5,
    orderIndex: 2,
    indicators: farmasiSwamedikasiSpec.indicators,
  });

  const tpGuruFarmasiDisiplin = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: null,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiGuruDisiplinSpec.title,
    description: farmasiGuruDisiplinSpec.description,
    assessorRole: "TEACHER",
    defaultFollowUp: farmasiGuruDisiplinSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 1,
    indicators: farmasiGuruDisiplinSpec.indicators,
  });

  const tpGuruFarmasiPresentasi = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: null,
    templateGroup: "FARMASI_2026",
    concentration: farmasiPreset.concentration,
    title: farmasiGuruPresentasiSpec.title,
    description: farmasiGuruPresentasiSpec.description,
    assessorRole: "TEACHER",
    defaultFollowUp: farmasiGuruPresentasiSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 2,
    indicators: farmasiGuruPresentasiSpec.indicators,
  });

  const [
    tsmKomponenSpec,
    tsmBengkelSpec,
    tsmGuruDisiplinSpec,
    tsmGuruPresentasiSpec,
  ] = tsmPreset.objectives;

  const tpBengkelKomponen = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiBengkel.id,
    templateGroup: "TSM_2026",
    concentration: tsmPreset.concentration,
    title: tsmKomponenSpec.title,
    description: tsmKomponenSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: tsmKomponenSpec.defaultFollowUp,
    weight: 2,
    orderIndex: 1,
    indicators: tsmKomponenSpec.indicators,
  });

  const tpBengkelKelola = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: dudiBengkel.id,
    templateGroup: "TSM_2026",
    concentration: tsmPreset.concentration,
    title: tsmBengkelSpec.title,
    description: tsmBengkelSpec.description,
    assessorRole: "INSTRUCTOR",
    defaultFollowUp: tsmBengkelSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 2,
    indicators: tsmBengkelSpec.indicators,
  });

  const tpGuruTsmDisiplin = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: null,
    templateGroup: "TSM_2026",
    concentration: tsmPreset.concentration,
    title: tsmGuruDisiplinSpec.title,
    description: tsmGuruDisiplinSpec.description,
    assessorRole: "TEACHER",
    defaultFollowUp: tsmGuruDisiplinSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 3,
    indicators: tsmGuruDisiplinSpec.indicators,
  });

  const tpGuruTsmPresentasi = await createObjectiveWithIndicators({
    teacherId: teacher.id,
    dudiId: null,
    templateGroup: "TSM_2026",
    concentration: tsmPreset.concentration,
    title: tsmGuruPresentasiSpec.title,
    description: tsmGuruPresentasiSpec.description,
    assessorRole: "TEACHER",
    defaultFollowUp: tsmGuruPresentasiSpec.defaultFollowUp,
    weight: 1,
    orderIndex: 4,
    indicators: tsmGuruPresentasiSpec.indicators,
  });

  // 4. 3 Murid Demo (1 murid dengan 2 penempatan TRS)
  const studentAnanda = await prisma.student.create({
    data: {
      nis: "20241001",
      name: "Ananda Putri Lestari",
      className: "XII Farmasi 1",
      programKeahlian: farmasiPreset.programKeahlian,
      concentration: farmasiPreset.concentration,
      teacherId: teacher.id,
    },
  });

  const studentNadia = await prisma.student.create({
    data: {
      nis: "20241002",
      name: "Nadia Kusuma Dewi",
      className: "XII Farmasi 1",
      programKeahlian: farmasiPreset.programKeahlian,
      concentration: farmasiPreset.concentration,
      teacherId: teacher.id,
    },
  });

  const studentRizky = await prisma.student.create({
    data: {
      nis: "20242001",
      name: "Rizky Pratama Putra",
      className: "XII TSM 1",
      programKeahlian: tsmPreset.programKeahlian,
      concentration: tsmPreset.concentration,
      teacherId: teacher.id,
    },
  });

  // Placements with isolated per-DUDI instructorNote
  const placementAnanda = await prisma.placement.create({
    data: {
      studentId: studentAnanda.id,
      dudiId: dudiApotek.id,
      jobTitle: "Asisten Pelayanan Resep & Administrasi Apotek",
      startDate: new Date("2025-12-01T00:00:00.000Z"),
      endDate: new Date("2026-05-30T00:00:00.000Z"),
      status: "COMPLETED",
      rotationOrder: 1,
      instructorNote:
        "Murid cepat beradaptasi dengan ritme pelayanan resep apotek dan komunikatif terhadap pasien.",
    },
  });

  const placementNadiaR1 = await prisma.placement.create({
    data: {
      studentId: studentNadia.id,
      dudiId: dudiApotek.id,
      jobTitle: "Rotasi 1 — Unit Pelayanan Resep & Logistik",
      startDate: new Date("2025-12-01T00:00:00.000Z"),
      endDate: new Date("2026-02-28T00:00:00.000Z"),
      status: "ROTATED",
      rotationOrder: 1,
      instructorNote: "Teliti pada penyiapan resep dan tertib mengarsipkan faktur.",
    },
  });

  const placementNadiaR2 = await prisma.placement.create({
    data: {
      studentId: studentNadia.id,
      dudiId: dudiKlinik.id,
      jobTitle: "Rotasi 2 — Unit Swamedikasi & Farmakologi Klinik",
      startDate: new Date("2026-03-02T00:00:00.000Z"),
      endDate: new Date("2026-05-30T00:00:00.000Z"),
      status: "ACTIVE",
      rotationOrder: 2,
      instructorNote:
        "Perkembangan signifikan pada simulasi edukasi swamedikasi pasien.",
    },
  });

  const placementRizky = await prisma.placement.create({
    data: {
      studentId: studentRizky.id,
      dudiId: dudiBengkel.id,
      jobTitle: "Junior Mekanik Servis Berkala",
      startDate: new Date("2025-12-01T00:00:00.000Z"),
      endDate: new Date("2026-05-30T00:00:00.000Z"),
      status: "ACTIVE",
      rotationOrder: 1,
      instructorNote:
        "Wajib mengikuti sesi remedi praktik K3 kelistrikan, pengukuran multimeter, penyetelan busi, dan bleeding rem sebelum penarikan PKL.",
    },
  });

  // 5. Assessments (Tugas 1 & Tugas 2)
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpApotekResep,
    taskNumber: 1,
    assessedAt: new Date("2026-02-12T08:30:00.000Z"),
    zeroOrderIndexes: [7, 17, 18, 19],
    notes: "Etiket perlu lebih rapi dan verifikasi pemahaman pasien perlu ditekankan.",
  });
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpApotekResep,
    taskNumber: 2,
    assessedAt: new Date("2026-04-20T09:15:00.000Z"),
    zeroOrderIndexes: [17],
    notes: "Peningkatan sangat baik, komunikasi pasien ramah dan teliti.",
  });
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpApotekAdmin,
    taskNumber: 1,
    assessedAt: new Date("2026-02-25T10:00:00.000Z"),
    zeroOrderIndexes: [3],
    notes: "Masih adaptasi input software kasir.",
  });
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpApotekAdmin,
    taskNumber: 2,
    assessedAt: new Date("2026-05-04T11:00:00.000Z"),
    zeroOrderIndexes: [],
    notes: "Sangat cekatan dalam stok opname dan arsip faktur.",
  });
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpGuruFarmasiDisiplin,
    taskNumber: 1,
    assessedAt: new Date("2026-05-15T13:00:00.000Z"),
    zeroOrderIndexes: [],
    notes: "Logbook lengkap, rapi, dan dikumpulkan tepat waktu setiap bulan.",
  });
  await seedAssessment({
    studentId: studentAnanda.id,
    placementId: placementAnanda.id,
    learningObjective: tpGuruFarmasiPresentasi,
    taskNumber: 1,
    assessedAt: new Date("2026-05-22T10:30:00.000Z"),
    zeroOrderIndexes: [5],
    notes: "Paparan jelas dan percaya diri; tambahkan tangkapan layar alur aplikasi kasir.",
  });

  // Nadia (TRS)
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR1.id,
    learningObjective: tpApotekResep,
    taskNumber: 1,
    assessedAt: new Date("2026-01-18T09:00:00.000Z"),
    zeroOrderIndexes: [5, 7, 9, 17, 18],
    notes: "Perlu ketelitian ulang saat double check kesesuaian resep.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR1.id,
    learningObjective: tpApotekResep,
    taskNumber: 2,
    assessedAt: new Date("2026-02-20T10:00:00.000Z"),
    zeroOrderIndexes: [17, 18],
    notes: "Siap rotasi ke unit klinik, komunikasi obat terus dilatih.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR1.id,
    learningObjective: tpApotekAdmin,
    taskNumber: 1,
    assessedAt: new Date("2026-02-24T14:00:00.000Z"),
    zeroOrderIndexes: [2],
    notes: "Pencatatan kartu stok tertib.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR2.id,
    learningObjective: tpKlinikFarmakologi,
    taskNumber: 1,
    assessedAt: new Date("2026-04-02T09:30:00.000Z"),
    zeroOrderIndexes: [5],
    notes: "Pengelompokan FEFO/FIFO sangat rapi.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR2.id,
    learningObjective: tpKlinikFarmakologi,
    taskNumber: 2,
    assessedAt: new Date("2026-05-08T10:30:00.000Z"),
    zeroOrderIndexes: [],
    notes: "Menguasai seluruh golongan dan penyimpanan sediaan obat.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR2.id,
    learningObjective: tpKlinikSwamedikasi,
    taskNumber: 1,
    assessedAt: new Date("2026-04-15T11:00:00.000Z"),
    zeroOrderIndexes: [2, 4],
    notes: "Masih ragu mengenali gejala yang harus dirujuk ke dokter.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR2.id,
    learningObjective: tpKlinikSwamedikasi,
    taskNumber: 2,
    assessedAt: new Date("2026-05-12T11:30:00.000Z"),
    zeroOrderIndexes: [4],
    notes: "Sudah membaik setelah sesi simulasi bersama apoteker.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR1.id,
    learningObjective: tpGuruFarmasiDisiplin,
    taskNumber: 1,
    assessedAt: new Date("2026-05-18T09:00:00.000Z"),
    zeroOrderIndexes: [6],
    notes: "Disiplin lintas dua lokasi PKL terjaga baik.",
  });
  await seedAssessment({
    studentId: studentNadia.id,
    placementId: placementNadiaR1.id,
    learningObjective: tpGuruFarmasiPresentasi,
    taskNumber: 1,
    assessedAt: new Date("2026-05-23T09:45:00.000Z"),
    zeroOrderIndexes: [],
    notes: "Mampu membandingkan alur bisnis apotek ritel dan instalasi farmasi klinik dengan tajam.",
  });

  // Rizky (TSM — Belum Kompeten < 70)
  await seedAssessment({
    studentId: studentRizky.id,
    placementId: placementRizky.id,
    learningObjective: tpBengkelKomponen,
    taskNumber: 1,
    assessedAt: new Date("2026-02-10T10:00:00.000Z"),
    zeroOrderIndexes: [1, 4, 6, 8, 9, 11, 12, 16],
    notes: "Belum membuka service manual sebelum bekerja dan keliru urutan melepas kabel aki.",
  });
  await seedAssessment({
    studentId: studentRizky.id,
    placementId: placementRizky.id,
    learningObjective: tpBengkelKomponen,
    taskNumber: 2,
    assessedAt: new Date("2026-04-14T13:30:00.000Z"),
    zeroOrderIndexes: [4, 8, 9, 11, 12, 14, 16],
    notes: "Penggunaan multimeter, feeler gauge busi, dan bleeding rem masih butuh pendampingan.",
  });
  await seedAssessment({
    studentId: studentRizky.id,
    placementId: placementRizky.id,
    learningObjective: tpBengkelKelola,
    taskNumber: 1,
    assessedAt: new Date("2026-04-18T15:00:00.000Z"),
    zeroOrderIndexes: [1, 4],
    notes: "Pemilahan limbah B3 dan pencatatan PKB perlu dibiasakan kembali.",
  });
  await seedAssessment({
    studentId: studentRizky.id,
    placementId: placementRizky.id,
    learningObjective: tpGuruTsmDisiplin,
    taskNumber: 1,
    assessedAt: new Date("2026-05-10T11:00:00.000Z"),
    zeroOrderIndexes: [3, 5, 8, 9],
    notes: "Pengisian logbook harian sempat tertinggal 2 minggu dan perlu pengingat instruktur.",
  });

  // 6. Attendance & Final Notes (instructorFinalNote left null so per-placement notes compose automatically)
  await prisma.attendanceAndFinalNote.create({
    data: {
      studentId: studentAnanda.id,
      sickDays: 1,
      permitDays: 0,
      absentDays: 0,
      teacherFinalNote:
        "Ananda menunjukkan etos kerja, ketelitian, dan kedisiplinan logbook yang sangat baik sepanjang PKL.",
      instructorFinalNote: null,
      finalizedAt: new Date("2026-05-28T08:00:00.000Z"),
    },
  });

  await prisma.attendanceAndFinalNote.create({
    data: {
      studentId: studentNadia.id,
      sickDays: 2,
      permitDays: 1,
      absentDays: 0,
      teacherFinalNote:
        "Mampu menuntaskan dua rotasi TRS (Apotek ritel & Klinik) dengan adaptasi budaya kerja yang sangat baik.",
      instructorFinalNote: null,
    },
  });

  await prisma.attendanceAndFinalNote.create({
    data: {
      studentId: studentRizky.id,
      sickDays: 1,
      permitDays: 2,
      absentDays: 3,
      teacherFinalNote:
        "Memerlukan pendampingan intensif kedisiplinan kehadiran, kelengkapan logbook, dan jadwal ulang presentasi.",
      instructorFinalNote: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      teacherId: teacher.id,
      studentId: studentAnanda.id,
      actorRole: "TEACHER",
      actorLabel: teacher.name,
      action: "FINALIZE_REPORT",
      entityType: "Student",
      entityId: studentAnanda.id,
      summary: "Seed demo: Rapor PKL Ananda Putri Lestari difinalisasi dan dikunci.",
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
