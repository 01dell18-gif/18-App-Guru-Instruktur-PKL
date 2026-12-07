import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";

export async function GET() {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ teacher });
}
