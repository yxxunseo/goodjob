import { describe, expect, it } from "vitest";
import { contentDisposition, extensionOf, hasExpectedHeader, maxUploadBytes, sanitizeDisplayName } from "@/lib/files";

const enc = (s: string) => new TextEncoder().encode(s);
const PDF = enc("%PDF-1.7\n");
const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
const OLE2 = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00]);

describe("extensionOf", () => {
  it("accepts allowed extensions case-insensitively", () => {
    expect(extensionOf("이력서.PDF")).toBe("pdf");
    expect(extensionOf("cover.docx")).toBe("docx");
    expect(extensionOf("resume.hwpx")).toBe("hwpx");
  });

  it("rejects other extensions", () => {
    expect(extensionOf("run.exe")).toBeNull();
    expect(extensionOf("noext")).toBeNull();
  });
});

describe("hasExpectedHeader", () => {
  it("accepts a real PDF", () => {
    expect(hasExpectedHeader("pdf", PDF)).toBe(true);
  });

  it("rejects a text file renamed to .pdf", () => {
    expect(hasExpectedHeader("pdf", enc("hello world"))).toBe(false);
  });

  it("checks ZIP for docx and hwpx, OLE2 for hwp", () => {
    expect(hasExpectedHeader("docx", ZIP)).toBe(true);
    expect(hasExpectedHeader("hwpx", ZIP)).toBe(true);
    expect(hasExpectedHeader("hwp", OLE2)).toBe(true);
    expect(hasExpectedHeader("hwp", ZIP)).toBe(false);
  });
});

describe("sanitizeDisplayName", () => {
  it("strips directory components", () => {
    expect(sanitizeDisplayName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeDisplayName("C:\\docs\\resume.pdf")).toBe("resume.pdf");
  });

  it("falls back when the name is empty", () => {
    expect(sanitizeDisplayName("   ")).toBe("file");
  });
});

describe("contentDisposition", () => {
  it("forces attachment and encodes non-ASCII names", () => {
    const header = contentDisposition("자기소개서.pdf");
    expect(header.startsWith("attachment;")).toBe(true);
    expect(header).toContain(`filename*=UTF-8''${encodeURIComponent("자기소개서.pdf")}`);
  });
});

describe("maxUploadBytes", () => {
  it("reads MAX_UPLOAD_MB", () => {
    expect(maxUploadBytes()).toBe(10 * 1024 * 1024);
  });
});
