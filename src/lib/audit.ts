import { prisma } from "./prisma";
import { pruneAuditLogs } from "./system-settings";

export async function recordAuditLog(params: {
  teacherId: string;
  studentId?: string | null;
  actorRole: "TEACHER" | "INSTRUCTOR" | "ADMIN";
  actorLabel: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        teacherId: params.teacherId,
        studentId: params.studentId ?? null,
        actorRole: params.actorRole,
        actorLabel: params.actorLabel,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary.slice(0, 500),
      },
    });
    await pruneAuditLogs();
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
