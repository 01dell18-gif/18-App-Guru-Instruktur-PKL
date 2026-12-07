export interface ConcentrationOption {
  program: string;
  concentration: string;
}

/**
 * Daftar Konsentrasi & Program Keahlian SMK (Spektrum Kurikulum Merdeka).
 * Dipakai pada Pilih Cepat Jurusan (Murid), saran bidang DUDI, dan sheet panduan Excel.
 */
export const CONCENTRATION_OPTIONS: ConcentrationOption[] = [
  {
    program: "Desain Komunikasi Visual",
    concentration: "Desain Komunikasi Visual",
  },
  {
    program: "Teknik Jaringan Komputer dan Telekomunikasi",
    concentration: "Teknik Komputer dan Jaringan",
  },
  {
    program: "Teknologi Farmasi",
    concentration: "Layanan Penunjang Kefarmasian Klinis dan Komunitas",
  },
  {
    program: "Pemasaran",
    concentration: "Bisnis Digital",
  },
  {
    program: "Manajemen Perkantoran dan Layanan Bisnis",
    concentration: "Manajemen Perkantoran",
  },
  {
    program: "Akuntansi dan Keuangan Lembaga",
    concentration: "Layanan Perbankan",
  },
  {
    program: "Akuntansi dan Keuangan Lembaga",
    concentration: "Akuntansi",
  },
  {
    program: "Teknik Otomotif",
    concentration: "Teknik Sepeda Motor",
  },
  {
    program: "Pengembangan Perangkat Lunak dan Gim",
    concentration: "Rekayasa Perangkat Lunak",
  },
  {
    program: "Animasi",
    concentration: "Animasi",
  },
  {
    program: "Perhotelan",
    concentration: "Perhotelan",
  },
];

export function findProgramByConcentration(
  concentration: string
): string | null {
  const norm = concentration.trim().toLowerCase().replace(/\s+/g, " ");
  const hit = CONCENTRATION_OPTIONS.find(
    (c) => c.concentration.toLowerCase() === norm
  );
  return hit?.program ?? null;
}
