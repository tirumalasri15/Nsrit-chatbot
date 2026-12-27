/**
 * Normalizes AI assistant replies so they render cleanly in plain Markdown:
 * 1. Converts accidental LaTeX math syntax like `$10^{\text{th}}$` into plain text (`10th`).
 * 2. Deduplicates inline `(Source: ...)` citations so the source appears only once at the end.
 */
export function cleanChatbotReply(raw: string): string {
  if (!raw) return raw;

  let text = raw;

  // 1. Clean LaTeX expressions wrapped in $...$ (only when LaTeX syntax is actually present)
  text = text.replace(/\$([^$\n]+)\$/g, (fullMatch, inner: string) => {
    const looksLikeLatex = /[\\^_{}]/.test(inner);
    if (!looksLikeLatex) return fullMatch;

    const cleaned = inner
      .replace(/\\(?:text|mathrm|textbf|textit|mathit|mathbf)\{([^{}]*)\}/g, "$1")
      .replace(/\^\{([^{}]*)\}/g, "$1")
      .replace(/\^([A-Za-z0-9]+)/g, "$1")
      .replace(/_\{([^{}]*)\}/g, "$1")
      .replace(/\\([%,\s])/g, "$1")
      .replace(/\\[a-zA-Z]+/g, "")
      .replace(/[{}]/g, "")
      .trim();

    return cleaned || fullMatch;
  });

  // Also catch unwrapped superscripts like 10^{\text{th}}
  text = text
    .replace(/\\(?:text|mathrm|textbf|textit)\{([^{}]*)\}/g, "$1")
    .replace(/\b(\d+)\^\{([A-Za-z]+)\}/g, "$1$2");

  // 2. Collect and remove repeated (Source: ...) citations, appending unique source(s) once at the end
  const seenSources = new Set<string>();
  const uniqueSources: string[] = [];

  const sourceRegex = /\s*\*?\(\s*Sources?\s*:\s*([^)]+?)\s*\)\*?(?:\s*\.)?/gi;

  const lines = text.split("\n").map((line) => {
    const stripped = line.replace(sourceRegex, (_m, srcContent: string) => {
      const normalized = srcContent.replace(/\s+/g, " ").replace(/[.,;]+$/, "").trim();
      const key = normalized.toLowerCase();
      if (normalized && !seenSources.has(key)) {
        seenSources.add(key);
        uniqueSources.push(normalized);
      }
      return "";
    });

    return stripped
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\s+([.,;:])/g, "$1")
      .trimEnd();
  });

  const filteredLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (filteredLines.length > 0 && filteredLines[filteredLines.length - 1] !== "") {
        filteredLines.push("");
      }
      continue;
    }
    filteredLines.push(line);
  }
  while (filteredLines.length > 0 && filteredLines[filteredLines.length - 1] === "") {
    filteredLines.pop();
  }

  let result = filteredLines.join("\n").trim();

  if (uniqueSources.length > 0) {
    const label = uniqueSources.length === 1 ? "Source" : "Sources";
    const sourceLine = `*(${label}: ${uniqueSources.join("; ")})*`;
    result = result ? `${result}\n\n${sourceLine}` : sourceLine;
  }

  return result;
}

