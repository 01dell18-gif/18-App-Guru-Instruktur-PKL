import Link from "next/link";
import { headers } from "next/headers";
import { getStudentSession } from "@/lib/auth";
import { getStudentPortfolioBundle } from "@/lib/student-deliverables";
import { resolveRequestOriginFromHeaders } from "@/lib/portal-url";
import { StudentPortfolioPrintClient } from "@/components/StudentPortfolioPrintClient";

export default async function StudentPortalReportPage() {
  const student = await getStudentSession();
  if (!student) {
    return (
      <div className="min-h-screen bg-app-gradient flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-line bg-white p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-base font-extrabold text-brand-950">
            Sesi Portal Murid Diperlukan
          </h1>
          <p className="text-xs text-muted">
            Silakan masuk terlebih dahulu menggunakan NIS dan PIN Portal Murid
            untuk mencetak PDF atau mengunduh Word (.doc) portofolio Anda.
          </p>
          <Link
            href="/murid"
            className="inline-flex items-center justify-center rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold"
          >
            Masuk Portal Murid
          </Link>
        </div>
      </div>
    );
  }

  const bundle = await getStudentPortfolioBundle(student.id, student.teacherId);
  if (!bundle) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-muted">
        Data portofolio murid tidak ditemukan.
      </div>
    );
  }

  const hdrs = await headers();
  const originBase = resolveRequestOriginFromHeaders(hdrs);

  return (
    <StudentPortfolioPrintClient
      bundle={bundle}
      viewerRole="STUDENT"
      originBase={originBase}
    />
  );
}
