import QRCode from "qrcode";

/**
 * Menghasilkan Data URI PNG (base64) QR Code secara offline di browser maupun Node.js.
 * Tidak pernah mengirim URL rahasia/Magic Link ke layanan pihak ketiga.
 */
export async function generateQrDataUrl(
  text: string,
  sizePx = 240
): Promise<string> {
  const clean = text.trim();
  if (!clean) return "";
  try {
    return await QRCode.toDataURL(clean, {
      width: sizePx,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });
  } catch {
    return "";
  }
}
