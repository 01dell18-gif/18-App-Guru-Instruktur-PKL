import { NextResponse } from "next/server";
import { clearDudiSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  clearDudiSessionCookie(res, req);
  return res;
}
