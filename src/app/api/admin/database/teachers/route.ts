import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { masterTeacherCreateSchema } from "@/lib/master-database";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const department = (url.searchParams.get("department") ?? "").trim();
  const accountStatus = (url.searchParams.get("accountStatus") ?? "ALL").trim();

  const [masters, accounts] = await Promise.all([
    prisma.masterTeacher.findMany({
      orderBy: [{ name: "asc" }],
      include: {
        linkedTeacher: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    }),
    prisma.teacher.findMany({
      where: { role: "TEACHER" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    }),
  ]);

  const accountByEmail = new Map(
    accounts.map((a) => [a.email.trim().toLowerCase(), a])
  );

  // Opportunistically link matching email if linkedTeacherId was empty
  const enriched = await Promise.all(
    masters.map(async (m) => {
      let account = m.linkedTeacher;
      if (!account) {
        const hit = accountByEmail.get(m.email.trim().toLowerCase()) ?? null;
        if (hit) {
          account = hit;
          await prisma.masterTeacher
            .update({
              where: { id: m.id },
              data: { linkedTeacherId: hit.id },
            })
            .catch(() => null);
        }
      }
      return {
        ...m,
        linkedTeacherId: account?.id ?? m.linkedTeacherId,
        linkedTeacher: account ?? null,
        hasAccount: Boolean(account),
      };
    })
  );

  const filtered = enriched.filter((t) => {
    if (department && t.department !== department) return false;
    if (accountStatus === "HAS_ACCOUNT" && !t.hasAccount) return false;
    if (accountStatus === "NO_ACCOUNT" && t.hasAccount) return false;
    if (q) {
      const hay = [t.name, t.nip, t.email, t.phone, t.department, t.notes]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const departments = Array.from(
    new Set(masters.map((m) => m.department).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "id"));

  return NextResponse.json({
    teachers: filtered,
    filterOptions: { departments },
    stats: {
      total: enriched.length,
      filtered: filtered.length,
      hasAccount: enriched.filter((t) => t.hasAccount).length,
      noAccount: enriched.filter((t) => !t.hasAccount).length,
    },
  });
}

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = masterTeacherCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data guru master tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const emailLower = d.email.toLowerCase();
    const existingAccount = await prisma.teacher.findUnique({
      where: { email: emailLower },
      select: { id: true },
    });

    const created = await prisma.masterTeacher.create({
      data: {
        name: d.name,
        nip: d.nip ?? "",
        email: emailLower,
        phone: d.phone ?? "",
        department: d.department ?? "",
        notes: d.notes ?? "",
        linkedTeacherId: existingAccount?.id ?? null,
      },
      include: {
        linkedTeacher: {
          select: { id: true, name: true, email: true, role: true, isActive: true },
        },
      },
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "CREATE_MASTER_TEACHER",
      entityType: "MasterTeacher",
      entityId: created.id,
      summary: `Data Guru Master "${created.name}" (${created.email}) ditambahkan.`,
    });

    return NextResponse.json(
      {
        teacher: {
          ...created,
          hasAccount: Boolean(created.linkedTeacher),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email guru sudah terdaftar pada Database Guru Master." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/database/teachers]", err);
    return NextResponse.json(
      { error: "Gagal menambahkan data guru ke Database Master." },
      { status: 500 }
    );
  }
}
