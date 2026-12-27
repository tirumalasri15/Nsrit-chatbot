import path from "path";
import { PDFParse } from "pdf-parse";
import * as mammothMod from "mammoth";
import { GoogleGenAI } from "@google/genai";

const mammoth = ((mammothMod as any).default || mammothMod) as typeof import("mammoth");

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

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
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return cleanExtractedText(result.text || "");
      } finally {
        await parser.destroy().catch(() => {});
      }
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
