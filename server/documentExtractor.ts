import path from "path";
import * as mammothMod from "mammoth";
import { GoogleGenAI } from "@google/genai";

const mammoth = ((mammothMod as any).default || mammothMod) as typeof import("mammoth");

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * Polyfills browser canvas globals expected at module-evaluation time by pdfjs-dist
 * when @napi-rs/canvas native binaries are absent in serverless Node runtimes (e.g. Vercel).
 */
function ensurePdfJsPolyfills(): void {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.DOMMatrix === "undefined") {
    g.DOMMatrix = class DOMMatrixPolyfill {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
      constructor(init?: number[] | string) {
        if (Array.isArray(init) && init.length >= 6) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = init;
        }
      }
      multiply(other?: Partial<DOMMatrixPolyfill>) {
        return new DOMMatrixPolyfill([this.a, this.b, this.c, this.d, this.e, this.f]).multiplySelf(other);
      }
      multiplySelf(other?: Partial<DOMMatrixPolyfill>) {
        if (!other) return this;
        const oa = other.a ?? 1, ob = other.b ?? 0, oc = other.c ?? 0;
        const od = other.d ?? 1, oe = other.e ?? 0, of = other.f ?? 0;
        const a = this.a * oa + this.c * ob;
        const b = this.b * oa + this.d * ob;
        const c = this.a * oc + this.c * od;
        const d = this.b * oc + this.d * od;
        const e = this.a * oe + this.c * of + this.e;
        const f = this.b * oe + this.d * of + this.f;
        this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f;
        return this;
      }
      preMultiplySelf(other?: Partial<DOMMatrixPolyfill>) {
        if (!other) return this;
        const res = new DOMMatrixPolyfill([
          other.a ?? 1, other.b ?? 0, other.c ?? 0,
          other.d ?? 1, other.e ?? 0, other.f ?? 0,
        ]).multiplySelf(this);
        this.a = res.a; this.b = res.b; this.c = res.c;
        this.d = res.d; this.e = res.e; this.f = res.f;
        return this;
      }
      translate(tx = 0, ty = 0) {
        return this.multiply({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty });
      }
      translateSelf(tx = 0, ty = 0) {
        return this.multiplySelf({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty });
      }
      scale(sx = 1, sy = sx) {
        return this.multiply({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
      }
      scaleSelf(sx = 1, sy = sx) {
        return this.multiplySelf({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
      }
      inverse() {
        return new DOMMatrixPolyfill([this.a, this.b, this.c, this.d, this.e, this.f]).invertSelf();
      }
      invertSelf() {
        const det = this.a * this.d - this.b * this.c;
        if (!det) {
          this.a = NaN; this.b = NaN; this.c = NaN; this.d = NaN; this.e = NaN; this.f = NaN;
          return this;
        }
        const a = this.d / det;
        const b = -this.b / det;
        const c = -this.c / det;
        const d = this.a / det;
        const e = (this.c * this.f - this.d * this.e) / det;
        const f = (this.b * this.e - this.a * this.f) / det;
        this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f;
        return this;
      }
      transformPoint(p: { x?: number; y?: number } = {}) {
        const x = p.x ?? 0;
        const y = p.y ?? 0;
        return {
          x: this.a * x + this.c * y + this.e,
          y: this.b * x + this.d * y + this.f,
        };
      }
    };
  }
  if (typeof g.ImageData === "undefined") {
    g.ImageData = class ImageDataPolyfill {};
  }
  if (typeof g.Path2D === "undefined") {
    g.Path2D = class Path2DPolyfill {
      addPath() {}
    };
  }
}

async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  ensurePdfJsPolyfills();
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text || "";
  } finally {
    await parser.destroy().catch(() => {});
  }
}

function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Extracts readable text from PDF (pdf-parse), DOCX (mammoth), TXT (UTF-8),
 * or images (Gemini Vision) so uploaded circulars/files are searchable by EMS Assistant.
 */
export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  const mime = (mimeType || "").toLowerCase();
  const ext = path.extname(fileName || "").toLowerCase();

  try {
    // 1. Plain text files (.txt)
    if (mime === "text/plain" || ext === ".txt") {
      return cleanExtractedText(buffer.toString("utf8"));
    }

    // 2. Microsoft Word (.docx)
    if (mime === DOCX_MIME || ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer });
      return cleanExtractedText(result.value || "");
    }

    // 3. PDF documents (.pdf)
    if (mime === "application/pdf" || ext === ".pdf") {
      const text = await parsePdfBuffer(buffer);
      return cleanExtractedText(text);
    }

    // 4. Images (.png, .jpg, .jpeg) via Gemini Vision
    if (
      mime.startsWith("image/") ||
      ext === ".png" ||
      ext === ".jpg" ||
      ext === ".jpeg"
    ) {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return "";
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" },
        },
      });

      const resolvedMime = mime.startsWith("image/")
        ? mime === "image/jpg"
          ? "image/jpeg"
          : mime
        : ext === ".png"
        ? "image/png"
        : "image/jpeg";

      const candidateModels = ["gemini-3.5-flash-lite", "gemini-2.5-flash"];
      for (const model of candidateModels) {
        try {
          const response = await Promise.race([
            ai.models.generateContent({
              model,
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      inlineData: {
                        mimeType: resolvedMime,
                        data: buffer.toString("base64"),
                      },
                    },
                    {
                      text: "Transcribe all visible text, dates, circular numbers, fee amounts, tables, and instructions from this examination notice or document image verbatim. Do not invent or summarize.",
                    },
                  ],
                },
              ],
              config: { temperature: 0.1, maxOutputTokens: 2048 },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("Vision extraction timeout")), 20000)
            ),
          ]);
          const txt = response.text?.trim();
          if (txt) return cleanExtractedText(txt);
        } catch (err: any) {
          console.warn(`[extractor] Vision model ${model} failed:`, err?.message || err);
        }
      }
      return "";
    }

    return "";
  } catch (err: any) {
    console.warn(`[extractor] Text extraction failed for ${fileName}:`, err?.message || err);
    return "";
  }
}
