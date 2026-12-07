import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  decryptPin,
  encryptPin,
  generateAccessToken,
  generatePinCode,
  requireTeacherApi,
} from "@/lib/auth";
import { clearRateLimitPrefix } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const bodySchema = z.object({
  regenerateToken: z.boolean().optional().default(false),
  regeneratePin: z.boolean().optional().default(true),
  unlockOnly: z.boolean().optional().default(false),
});

export async function POST(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.dudiPartner.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Mitra DUDI tidak ditemukan." },
      { status: 404 }
    );
  }

  const rawBody = await req.json().catch(() => ({}));
  const parsed = bodySchema.safeParse(rawBody);
  const opts = parsed.success
    ? parsed.data
    : { regenerateToken: false, regeneratePin: true, unlockOnly: false };

  const shouldBumpVersion =
    !opts.unlockOnly && (opts.regeneratePin || opts.regenerateToken);
  const newPlainPin =
    opts.regeneratePin && !opts.unlockOnly ? generatePinCode() : null;

  const updated = await prisma.dudiPartner.update({
    where: { id },
    data: {
      ...(opts.regenerateToken && !opts.unlockOnly
        ? { accessToken: generateAccessToken(existing.name) }
        : {}),
      ...(newPlainPin ? { pinCode: encryptPin(newPlainPin) } : {}),
      ...(shouldBumpVersion ? { pinVersion: { increment: 1 } } : {}),
      failedPinAttempts: 0,
      pinLockedUntil: null,
    },
  });

  // Clear all per-IP lockouts for this DUDI partner
  clearRateLimitPrefix(`dudi-pin:${existing.id}:`);

  await recordAuditLog({
    teacherId: existing.teacherId,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: opts.unlockOnly ? "UNLOCK_DUDI_PIN" : "ROTATE_DUDI_CREDENTIAL",
    entityType: "DudiPartner",
    entityId: existing.id,
    summary: opts.unlockOnly
      ? `Kunci PIN DUDI "${existing.name}" dibuka oleh Guru.`
      : `Kredensial DUDI "${existing.name}" dirotasi (${
          opts.regenerateToken ? "Magic Link" : ""
        }${opts.regenerateToken && opts.regeneratePin ? " + " : ""}${
          opts.regeneratePin ? "PIN" : ""
        }); sesi instruktur lama dicabut.`,
  });

  return NextResponse.json({
    dudiPartner: {
      ...updated,
      pinCode: newPlainPin ?? decryptPin(updated.pinCode),
    },
  });
}
