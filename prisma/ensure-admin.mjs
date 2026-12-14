import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existingCount = await prisma.teacher.count();
  if (existingCount > 0) {
    console.log(
      `[SIM-Nilai PKL] Database sudah berisi ${existingCount} akun guru/admin. Lewati inisialisasi admin awal.`
    );
    return;
  }

  const email = (process.env.INIT_ADMIN_EMAIL || "admin@smk.sch.id")
    .trim()
    .toLowerCase();
  const rawPass = (process.env.INIT_ADMIN_PASSWORD || "AdminPKL#2026").trim();
  const schoolName = (
    process.env.INIT_SCHOOL_NAME || "SMK Negeri 1 Klungkung"
  ).trim();

  const passwordHash = await bcrypt.hash(rawPass, 10);

  await prisma.teacher.create({
    data: {
      name: "Administrator PKL Sekolah",
      nip: "",
      email,
      username: "admin",
      passwordHash,
      role: "ADMIN",
      isActive: true,
      sessionVersion: 1,
      schoolName,
      schoolAddress: "",
      assessmentConfig: {
        create: {
          minPassingScore: 70,
          followUpThreshold: null,
          predicateMode: "KOMPETEN_BK",
          aggregationMode: "WEIGHTED",
          roundingMode: "ONE_DECIMAL",
          academicYear: "2026/2027",
          cityName: "Klungkung",
        },
      },
    },
  });

  console.log("=========================================================");
  console.log("[SIM-Nilai PKL] Akun Admin Awal Berhasil Dibuat:");
  console.log(`  Email/Username : ${email} (atau username: admin)`);
  console.log(`  Password Awal  : ${rawPass}`);
  console.log("  PENTING: Segera ganti password di menu Profil & TTD Saya!");
  console.log("=========================================================");
}

main()
  .catch((err) => {
    console.error("[SIM-Nilai PKL] Gagal inisialisasi admin awal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
