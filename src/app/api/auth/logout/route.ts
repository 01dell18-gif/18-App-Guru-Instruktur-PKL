import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearTeacherSessionCookie, getTeacherSession } from "@/lib/auth";

export async function POST(req: Request) {
  const teacher = await getTeacherSession();
  if (teacher) {
    // Server-side session revocation: invalidates all existing tokens for this teacher
    await prisma.teacher
      .update({
        where: { id: teacher.id },
        data: { sessionVersion: { increment: 1 } },
      })
      .catch(() => {});
  }
  const res = NextResponse.json({ ok: true });
  clearTeacherSessionCookie(res, req);
  return res;
}
