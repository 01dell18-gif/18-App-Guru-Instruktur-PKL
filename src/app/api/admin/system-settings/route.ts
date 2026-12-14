import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { systemSettingsUpdateSchema } from "@/lib/validation";
import {
  getGlobalSystemSettings,
  updateGlobalSystemSettings,
} from "@/lib/system-settings";
import { DEFAULT_LETTERHEAD_URL, DEFAULT_LOGO_URL } from "@/lib/branding";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const settings = await getGlobalSystemSettings();
  return NextResponse.json(
    {
      settings,
      defaults: {
        logoUrl: DEFAULT_LOGO_URL,
        letterheadUrl: DEFAULT_LETTERHEAD_URL,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = systemSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Pengaturan sistem tidak valid.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await updateGlobalSystemSettings({
      schoolName: d.schoolName,
      schoolAddress: d.schoolAddress,
      cityName: d.cityName,
      academicYear: d.academicYear,
      headmasterName: d.headmasterName,
      headmasterNip: d.headmasterNip,
      logoUrl: d.logoUrl,
      letterheadUrl: d.letterheadUrl,
      auditLogMaxCount: d.auditLogMaxCount,
      studentPortalEnabled: d.studentPortalEnabled,
      studentPortalShowInterimScore: d.studentPortalShowInterimScore,
      portalBaseUrl: d.portalBaseUrl,
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "UPDATE_SYSTEM_SETTINGS",
      entityType: "SystemSetting",
      summary: `Pengaturan Sistem diperbarui: ${updated.schoolName}, Kota=${updated.cityName}, TA=${updated.academicYear}, BatasLog=${updated.auditLogMaxCount}, PortalMurid=${
        updated.studentPortalEnabled ? "ON" : "OFF"
      }.`,
    });

    return NextResponse.json(
      {
        settings: updated,
        message:
          "Pengaturan Sistem (identitas sekolah, logo, kop surat, batas log audit & portal murid) berhasil disimpan dan diterapkan ke seluruh akun.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("PUT /api/admin/system-settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan sistem." },
      { status: 500 }
    );
  }
}
