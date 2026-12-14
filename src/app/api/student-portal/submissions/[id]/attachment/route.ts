import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStudentApi } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const sub = await prisma.studentTaskSubmission.findFirst({
    where: { id, studentId: student.id },
    select: {
      attachmentData: true,
      attachmentName: true,
      attachmentMime: true,
    },
  });

  if (!sub || !sub.attachmentData) {
    return NextResponse.json(
      { error: "Lampiran bukti tugas tidak ditemukan." },
      { status: 404 }
    );
  }

  const m = sub.attachmentData.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) {
    return NextResponse.json(
      { error: "Format lampiran tidak valid." },
      { status: 400 }
    );
  }

  const mime = sub.attachmentMime || m[1] || "application/octet-stream";
  const buf = Buffer.from(m[2], "base64");
  const safeName = (sub.attachmentName || "lampiran-bukti").replace(
    /[^\w.\-\s()]/g,
    "_"
  );

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
