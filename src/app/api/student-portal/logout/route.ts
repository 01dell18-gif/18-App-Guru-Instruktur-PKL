import { NextResponse } from "next/server";
import { clearStudentSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  clearStudentSessionCookie(res, req);
  return res;
}
