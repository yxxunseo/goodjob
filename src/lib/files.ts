import path from "node:path";

export const ALLOWED_EXTENSIONS = ["pdf", "docx", "hwp", "hwpx"] as const;
export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

export const CANONICAL_MIME: Record<AllowedExtension, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  hwp: "application/x-hwp",
  hwpx: "application/haansofthwpx",
};

const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04];
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46];

const HEADERS: Record<AllowedExtension, number[][]> = {
  pdf: [PDF_MAGIC],
  docx: [ZIP_MAGIC],
  hwpx: [ZIP_MAGIC],
  hwp: [OLE2_MAGIC],
};

export function maxUploadBytes() {
  const mb = Number(process.env.MAX_UPLOAD_MB ?? "10");
  return (Number.isFinite(mb) && mb > 0 ? mb : 10) * 1024 * 1024;
}

export function extensionOf(fileName: string): AllowedExtension | null {
  const ext = path.extname(fileName).slice(1).toLowerCase();
  return (ALLOWED_EXTENSIONS as readonly string[]).includes(ext) ? (ext as AllowedExtension) : null;
}

export function hasExpectedHeader(ext: AllowedExtension, bytes: Uint8Array) {
  return HEADERS[ext].some((magic) => magic.every((byte, i) => bytes[i] === byte));
}

// 경로 구분자와 제어문자를 제거하고 길이를 제한한다. 디스크 경로에는 사용하지 않는다.
export function sanitizeDisplayName(fileName: string) {
  const base = fileName.split(/[\\/]/).pop() ?? "file";
  return base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200) || "file";
}

export function contentDisposition(fileName: string) {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
