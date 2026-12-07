/**
 * Konfigurasi & normalisasi URL Logo Web dan Kop Surat Sekolah.
 * Mendukung link Google Drive (otomatis dikonversi ke direct image URL),
 * URL HTTPS langsung, path lokal /branding/*, serta data URI gambar raster
 * (PNG/JPEG/WebP/GIF — SVG ditolak untuk mencegah XSS).
 */

export const DEFAULT_LOGO_DRIVE_ID = "1RsaYOlG2TzvyCb6scUUeZT8tJrUAg0sY";
export const DEFAULT_LETTERHEAD_DRIVE_ID = "1vJK6bToB_nc631DX6leYeLRJpwzg8jMy";

export const DEFAULT_LOGO_URL =
  `https://drive.google.com/file/d/${DEFAULT_LOGO_DRIVE_ID}/view?usp=drive_link`;

export const DEFAULT_LETTERHEAD_URL =
  `https://drive.google.com/file/d/${DEFAULT_LETTERHEAD_DRIVE_ID}/view?usp=drive_link`;

export const LOCAL_DEFAULT_LOGO_PATH = "/branding/default-logo.png";
export const LOCAL_DEFAULT_LETTERHEAD_PATH = "/branding/default-kop.png";

/** Sentinel tersimpan di DB bila pengguna eksplisit menonaktifkan gambar (pakai ikon/teks). */
export const BRANDING_DISABLED_VALUE = "NONE";

/** Batas panjang karakter URL / data URI gambar (≈1,5 MB file asli dalam base64). */
export const MAX_BRANDING_URL_LENGTH = 2_100_000;

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

const DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,120}$/;

/** Mengekstrak ID file Google Drive dari berbagai format link berbagi. */
export function extractGoogleDriveFileId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();

  // https://drive.google.com/file/d/<ID>/view?...
  if (host === "drive.google.com" || host === "docs.google.com") {
    const fileMatch = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
    if (fileMatch && DRIVE_ID_RE.test(fileMatch[1])) {
      return fileMatch[1];
    }
    const dMatch = url.pathname.match(/\/d\/([A-Za-z0-9_-]+)/);
    if (dMatch && DRIVE_ID_RE.test(dMatch[1])) {
      return dMatch[1];
    }
    const idParam = url.searchParams.get("id");
    if (idParam && DRIVE_ID_RE.test(idParam)) {
      return idParam;
    }
  }

  // https://lh3.googleusercontent.com/d/<ID>=w1600
  if (host.endsWith(".googleusercontent.com")) {
    const lhMatch = url.pathname.match(/^\/d\/([A-Za-z0-9_-]+)/);
    if (lhMatch && DRIVE_ID_RE.test(lhMatch[1])) {
      return lhMatch[1];
    }
  }

  return null;
}

/** Validasi ketat URL / data URI branding (menolak javascript:, svg, http remote, //host). */
export function isValidBrandingUrlInput(raw: string | null | undefined): boolean {
  if (raw === null || raw === undefined) return true;
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === BRANDING_DISABLED_VALUE) return true;
  if (trimmed.length > MAX_BRANDING_URL_LENGTH) return false;

  // Data URI raster (non-SVG)
  if (trimmed.toLowerCase().startsWith("data:")) {
    return SAFE_RASTER_DATA_URI_RE.test(trimmed);
  }

  // Path lokal aman di bawah /branding/
  if (trimmed.startsWith("/")) {
    return (
      !trimmed.startsWith("//") &&
      /^\/branding\/[A-Za-z0-9._-]+$/.test(trimmed) &&
      !trimmed.includes("..")
    );
  }

  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:") return true;
    if (
      u.protocol === "http:" &&
      (u.hostname === "localhost" || u.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Menghasilkan daftar kandidat `src` berurutan untuk fallback otomatis `<img>`:
 * 1. Untuk link Google Drive → thumbnail w1600 -> lh3 w1600 -> (jika ID default) file lokal /branding/*.png
 * 2. Untuk URL HTTPS / data URI / path lokal → langsung dipakai
 * 3. Untuk "NONE" → array kosong (tampilkan ikon / kop teks saja)
 */
export function buildBrandingImageCandidates(
  rawUrl: string | null | undefined,
  kind: "logo" | "letterhead"
): string[] {
  const defaultSource =
    kind === "logo" ? DEFAULT_LOGO_URL : DEFAULT_LETTERHEAD_URL;
  const defaultDriveId =
    kind === "logo" ? DEFAULT_LOGO_DRIVE_ID : DEFAULT_LETTERHEAD_DRIVE_ID;
  const localDefaultPath =
    kind === "logo" ? LOCAL_DEFAULT_LOGO_PATH : LOCAL_DEFAULT_LETTERHEAD_PATH;

  const trimmed = (rawUrl ?? "").trim();
  if (trimmed === BRANDING_DISABLED_VALUE) {
    return [];
  }

  const effective = trimmed === "" ? defaultSource : trimmed;
  if (!isValidBrandingUrlInput(effective)) {
    return [localDefaultPath];
  }

  const driveId = extractGoogleDriveFileId(effective);
  if (driveId) {
    const size = kind === "logo" ? "w600" : "w1600";
    // Lewati uc?export=view (lambat / sering multi-redirect di Chrome saat offline)
    const list = [
      `https://drive.google.com/thumbnail?id=${driveId}&sz=${size}`,
      `https://lh3.googleusercontent.com/d/${driveId}=${size}`,
    ];
    if (driveId === defaultDriveId) {
      list.push(localDefaultPath);
    }
    return list;
  }

  return [effective];
}

/**
 * Nilai mentah untuk ditampilkan pada input form Pengaturan KKM.
 * Bila DB menyimpan null/kosong, tampilkan link default Google Drive yang diminta pengguna.
 */
export function getEditableBrandingValue(
  stored: string | null | undefined,
  kind: "logo" | "letterhead"
): string {
  const trimmed = (stored ?? "").trim();
  if (trimmed === BRANDING_DISABLED_VALUE) return "";
  if (trimmed === "") {
    return kind === "logo" ? DEFAULT_LOGO_URL : DEFAULT_LETTERHEAD_URL;
  }
  return trimmed;
}

/** Cek apakah aset sedang dinonaktifkan eksplisit (`NONE`). */
export function isBrandingDisabled(stored: string | null | undefined): boolean {
  return (stored ?? "").trim() === BRANDING_DISABLED_VALUE;
}

/** Normalisasi input dari API sebelum disimpan ke kolom DB. */
export function sanitizeStoredBrandingUrl(
  raw: string | null | undefined
): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (trimmed === BRANDING_DISABLED_VALUE) return BRANDING_DISABLED_VALUE;
  return trimmed;
}

/** Label ringkas sumber branding untuk UI preview. */
export function describeBrandingSource(
  rawUrl: string | null | undefined,
  kind: "logo" | "letterhead"
): { label: string; isDrive: boolean; isUpload: boolean; isDefault: boolean; isDisabled: boolean } {
  const trimmed = (rawUrl ?? "").trim();
  if (trimmed === BRANDING_DISABLED_VALUE) {
    return {
      label: kind === "logo" ? "Ikon bawaan (tanpa gambar logo)" : "Kop teks biasa (tanpa gambar)",
      isDrive: false,
      isUpload: false,
      isDefault: false,
      isDisabled: true,
    };
  }
  const defaultDriveId =
    kind === "logo" ? DEFAULT_LOGO_DRIVE_ID : DEFAULT_LETTERHEAD_DRIVE_ID;
  const effective = trimmed === "" ? (kind === "logo" ? DEFAULT_LOGO_URL : DEFAULT_LETTERHEAD_URL) : trimmed;
  if (effective.toLowerCase().startsWith("data:image/")) {
    return {
      label: "Gambar unggahan lokal (tersimpan di database)",
      isDrive: false,
      isUpload: true,
      isDefault: false,
      isDisabled: false,
    };
  }
  const driveId = extractGoogleDriveFileId(effective);
  if (driveId) {
    const isDef = driveId === defaultDriveId;
    return {
      label: isDef
        ? "Google Drive default sekolah (fallback lokal offline aktif)"
        : "Google Drive kustom (otomatis dikonversi ke gambar langsung)",
      isDrive: true,
      isUpload: false,
      isDefault: isDef,
      isDisabled: false,
    };
  }
  return {
    label: "URL gambar langsung",
    isDrive: false,
    isUpload: false,
    isDefault: false,
    isDisabled: false,
  };
}
