/**
 * Helper URL Portal Publik (Murid & Mitra DUDI) agar seluruh tautan selalu
 * menyesuaikan domain/host web yang sedang diakses, sekaligus mendukung
 * override kanonik opsional di Pengaturan Sistem Admin.
 */

export function normalizePortalBaseUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.origin;
  } catch {
    return "";
  }
}

export function isValidPortalBaseUrlInput(raw: string | null | undefined): boolean {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return true; // Kosong = otomatis mengikuti URL domain aktif
  try {
    const u = new URL(trimmed);
    return (
      (u.protocol === "http:" || u.protocol === "https:") &&
      Boolean(u.hostname) &&
      trimmed.length <= 240
    );
  } catch {
    return false;
  }
}

function firstHeaderVal(val: string | null): string {
  return val?.split(",")[0]?.trim() ?? "";
}

export function resolveRequestOriginFromHeaders(
  hdrs: { get(name: string): string | null },
  fallbackReqUrl?: string
): string {
  const fwdHeader = firstHeaderVal(hdrs.get("forwarded"));
  let fwdHost = "";
  let fwdProto = "";
  if (fwdHeader) {
    const hostMatch = fwdHeader.match(/host=([^;]+)/i);
    const protoMatch = fwdHeader.match(/proto=([^;]+)/i);
    if (hostMatch?.[1]) fwdHost = hostMatch[1].replace(/^"|"$/g, "").trim();
    if (protoMatch?.[1]) fwdProto = protoMatch[1].replace(/^"|"$/g, "").trim();
  }

  const xHost = firstHeaderVal(hdrs.get("x-forwarded-host"));
  const host = xHost || fwdHost || firstHeaderVal(hdrs.get("host"));
  if (host) {
    const rawProto =
      firstHeaderVal(hdrs.get("x-forwarded-proto")) ||
      fwdProto ||
      (host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(host)
        ? "http"
        : "https");
    const proto = rawProto === "https" ? "https" : "http";
    return normalizePortalBaseUrl(`${proto}://${host}`);
  }

  if (fallbackReqUrl) {
    try {
      const u = new URL(fallbackReqUrl);
      if (u.protocol === "http:" || u.protocol === "https:") {
        return u.origin;
      }
    } catch {
      // ignore
    }
  }

  return "";
}

export function resolveEffectiveOrigin(
  configuredBaseUrl?: string | null,
  runtimeOrigin?: string | null
): string {
  const configured = normalizePortalBaseUrl(configuredBaseUrl);
  if (configured) return configured;
  return normalizePortalBaseUrl(runtimeOrigin);
}

export function buildFullPortalUrl(originBase: string, relativePath: string): string {
  const cleanPath = relativePath.startsWith("/") ? relativePath : `/${relativePath}`;
  const cleanOrigin = normalizePortalBaseUrl(originBase);
  return cleanOrigin ? `${cleanOrigin}${cleanPath}` : cleanPath;
}
