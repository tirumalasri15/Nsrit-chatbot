/**
 * Pure formatting helpers for NSRIT EMS AI chatbot responses.
 * - Normalizes raw LaTeX / math / formatting artifacts into readable plain text / Unicode.
 * - Strips accidental HTML tags safely (React renders plain text nodes, never innerHTML).
 * - Collects inline/per-bullet citations into a single deduplicated "Sources" section at the bottom.
 */

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
};

function toUnicodeSuper(value: string): string {
  const chars = [...value];
  if (chars.every((c) => c in SUPERSCRIPT_MAP)) {
    return chars.map((c) => SUPERSCRIPT_MAP[c]).join('');
  }
  return `^${value}`;
}

function toUnicodeSub(value: string): string {
  const chars = [...value];
  if (chars.every((c) => c in SUBSCRIPT_MAP)) {
    return chars.map((c) => SUBSCRIPT_MAP[c]).join('');
  }
  return `_${value}`;
}

const ORDINAL_SUFFIX_RE = /^(?:\d+)?(?:st|nd|rd|th)$/i;

function convertLatexInner(expr: string): string {
  let out = expr;

  // Unwrap \text{...}, \mathrm{...}, \textbf{...}, \textit{...}, \mathbf{...}, \mathit{...}
  for (let pass = 0; pass < 3; pass++) {
    const next = out.replace(
      /\\(?:text|mathrm|textbf|textit|mathbf|mathit|operatorname|mathsf|mathtt)\s*\{([^{}]*)\}/g,
      '$1'
    );
    if (next === out) break;
    out = next;
  }

  // Fractions & square roots
  out = out.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1/$2)');
  out = out.replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)');

  // Common LaTeX symbols & escaped characters
  const symbolReplacements: Array<[RegExp, string]> = [
    [/\\(?:geq|ge)\b/g, '≥'],
    [/\\(?:leq|le)\b/g, '≤'],
    [/\\(?:neq|ne)\b/g, '≠'],
    [/\\approx\b/g, '≈'],
    [/\\times\b/g, '×'],
    [/\\div\b/g, '÷'],
    [/\\pm\b/g, '±'],
    [/\\mp\b/g, '∓'],
    [/\\cdot\b/g, '·'],
    [/\\infty\b/g, '∞'],
    [/\\(?:rightarrow|to)\b/g, '→'],
    [/\\leftarrow\b/g, '←'],
    [/\\Rightarrow\b/g, '⇒'],
    [/\\(?:dots|ldots|cdots)\b/g, '…'],
    [/\\degree\b|\\circ\b/g, '°'],
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\pi\b/g, 'π'],
    [/\\theta\b/g, 'θ'],
    [/\\sigma\b/g, 'σ'],
    [/\\mu\b/g, 'μ'],
    [/\\Sigma\b/g, 'Σ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\(?:quad|qquad)\b/g, ' '],
    [/\\[,;!]/g, ' '],
    [/\\%/g, '%'],
    [/\\&/g, '&'],
    [/\\\$/g, '$'],
    [/\\_/g, '_'],
    [/\\#/g, '#'],
    [/\\\{/g, '{'],
    [/\\\}/g, '}'],
    [/\\(?:left|right)\b/g, ''],
  ];
  for (const [re, replacement] of symbolReplacements) {
    out = out.replace(re, replacement);
  }

  // Ordinal superscripts: 10^{th} -> 10th, 1^{st} -> 1st, 2^{nd} -> 2nd, 3^{rd} -> 3rd
  out = out.replace(/(\d+)\s*\^\s*\{\s*(st|nd|rd|th)\s*\}/gi, '$1$2');
  out = out.replace(/(\d+)\s*\^\s*(st|nd|rd|th)\b/gi, '$1$2');

  // General braced superscripts / subscripts
  out = out.replace(/\^\s*\{([^{}]+)\}/g, (_, inner: string) => {
    const trimmed = inner.trim();
    if (ORDINAL_SUFFIX_RE.test(trimmed)) return trimmed;
    return toUnicodeSuper(trimmed);
  });
  out = out.replace(/\^([0-9n+\-]+)/g, (_, inner: string) => toUnicodeSuper(inner));

  out = out.replace(/_\s*\{([^{}]+)\}/g, (_, inner: string) => toUnicodeSub(inner.trim()));
  out = out.replace(/_([0-9+\-]+)/g, (_, inner: string) => toUnicodeSub(inner));

  // Simplify single-item parenthesized fractions like (1/2) -> 1/2
  out = out.replace(/^\(([^()]+)\/([^()]+)\)$/, '$1/$2');

  // Remove any remaining stray braces around simple text/numbers
  out = out.replace(/\{([^{}\s]+)\}/g, '$1');

  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Cleans raw LaTeX expressions, escaped markdown/code artifacts, and accidental HTML tags
 * while preserving normal text, Markdown syntax (###, -, **bold**, `code`), and currency ($100).
 */
export function normalizeLatexAndFormatting(raw: string): string {
  if (!raw) return '';

  // Normalize line endings and unescape literal backslash-escaped backticks
  let text = raw.replace(/\r\n/g, '\n').replace(/\\`/g, '`');

  // Preserve inline code spans verbatim (do not mutate inside `...`)
  const codeSpans: string[] = [];
  text = text.replace(/`([^`\n]+)`/g, (match) => {
    const idx = codeSpans.push(match) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  // Replace HTML <br> tags with newlines, strip other accidental HTML tags (e.g., <sup>th</sup> -> th)
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<sup>(.*?)<\/sup>/gi, (_, inner: string) => {
    const trimmed = inner.trim();
    if (ORDINAL_SUFFIX_RE.test(trimmed)) return trimmed;
    return toUnicodeSuper(trimmed);
  });
  text = text.replace(/<sub>(.*?)<\/sub>/gi, (_, inner: string) => toUnicodeSub(inner.trim()));
  text = text.replace(/<\/?(?:p|div|span|b|strong|i|em|u|ul|ol|li|h[1-6]|code|pre|script|style|a)\b[^>]*>/gi, '');

  // Block LaTeX $$...$$ and \[...\]
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr: string) => convertLatexInner(expr));
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, expr: string) => convertLatexInner(expr));

  // Inline LaTeX \(...\)
  text = text.replace(/\\\(([^)]*?)\\\)/g, (_, expr: string) => convertLatexInner(expr));

  // Inline LaTeX $...$ — avoid matching currency ranges like "$50 to $100"
  text = text.replace(/\$([^$\n]+?)\$/g, (full, expr: string) => {
    const trimmed = expr.trim();
    if (!trimmed) return full;
    // Skip prose between two dollar prices like "$50 to $100"
    if (/^\d[\d,]*(\.\d+)?\s+[a-zA-Z]{2,}/.test(trimmed) && !/[\\^_{}]/.test(trimmed)) {
      return full;
    }
    // Only unwrap if it looks like math/LaTeX or a standalone expression/number/ordinal
    if (
      /[\\^_{}=<>×÷±≥≤≠]/.test(trimmed) ||
      /^[0-9a-zA-Z\s+\-*/().,%]+$/.test(trimmed)
    ) {
      return convertLatexInner(trimmed);
    }
    return full;
  });

  // Catch unwrapped raw LaTeX artifacts outside $...$ (e.g. 10^{\text{th}}, \text{SSC}, \geq)
  text = text.replace(/(\d+)\s*\^\s*\{\s*\\(?:text|mathrm)\s*\{\s*(st|nd|rd|th)\s*\}\s*\}/gi, '$1$2');
  text = text.replace(/(\d+)\s*\^\s*\{\s*(st|nd|rd|th)\s*\}/gi, '$1$2');
  text = text.replace(
    /\\(?:text|mathrm|textbf|textit|mathbf|mathit)\s*\{([^{}]*)\}/g,
    '$1'
  );
  text = text.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
  text = text.replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)');
  text = text.replace(/\\(?:geq|ge)\b/g, '≥');
  text = text.replace(/\\(?:leq|le)\b/g, '≤');
  text = text.replace(/\\(?:neq|ne)\b/g, '≠');
  text = text.replace(/\\approx\b/g, '≈');
  text = text.replace(/\\times\b/g, '×');
  text = text.replace(/\\div\b/g, '÷');
  text = text.replace(/\\pm\b/g, '±');
  text = text.replace(/\\cdot\b/g, '·');
  text = text.replace(/\\(?:rightarrow|to)\b/g, '→');
  text = text.replace(/\\leftarrow\b/g, '←');
  text = text.replace(/\\%/g, '%');
  text = text.replace(/\\&/g, '&');

  // Restore code spans verbatim
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx: string) => codeSpans[Number(idx)] ?? '');

  // Clean up trailing LaTeX line-break artifacts (e.g. "text \\") and excess blank lines
  text = text
    .split('\n')
    .map((line) => line.replace(/\\\\\s*$/, '').replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

function normalizeSourceKey(source: string): string {
  return source
    .replace(/\*\*/g, '')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:]+$/g, '')
    .trim()
    .toLowerCase();
}

function cleanSourceLabel(raw: string): string {
  return raw
    .replace(/^\*+|\*+$/g, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^sources?\s*:\s*/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[.;]+$/g, '')
    .trim();
}

function splitMultipleSources(raw: string): string[] {
  // Split only on semicolons (titles often contain commas before dates like "Circular, 05 Oct 2026")
  return raw
    .split(/\s*;\s*/)
    .map(cleanSourceLabel)
    .filter((s) => s.length > 0);
}

export interface FormattedResponseParts {
  body: string;
  sources: string[];
}

/**
 * Extracts inline per-bullet citations and any existing "Sources" footer section,
 * deduplicates identical citations while preserving order/dates/accuracy,
 * and returns clean body text + consolidated sources list.
 */
export function extractSourcesAndBody(rawText: string): FormattedResponseParts {
  const normalized = normalizeLatexAndFormatting(rawText);
  if (!normalized) return { body: '', sources: [] };

  const seen = new Set<string>();
  const sources: string[] = [];

  const pushSource = (candidate: string) => {
    for (const part of splitMultipleSources(candidate)) {
      const key = normalizeSourceKey(part);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      sources.push(part);
    }
  };

  const lines = normalized.split('\n');
  const bodyLines: string[] = [];
  let inSourcesSection = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Detect start of a Sources heading section (e.g. "### Sources", "**Sources:**", "Sources:")
    if (/^(?:#{1,4}\s*)?(?:\*\*)?sources?(?:\*\*)?\s*:?\s*$/i.test(trimmed)) {
      inSourcesSection = true;
      continue;
    }

    // Inside a Sources section, collect bullet/numbered/plain source entries until a new heading
    if (inSourcesSection) {
      if (!trimmed) continue;
      if (/^#{1,4}\s+/.test(trimmed)) {
        inSourcesSection = false;
      } else {
        const entry = trimmed.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '');
        if (entry) pushSource(entry);
        continue;
      }
    }

    // Standalone "Source: ..." / "*(Source: ...)*" / "[Source: ...]" line
    const standaloneItalic = trimmed.match(/^\*\(\s*sources?\s*:\s*(.+?)\s*\)\*\.?$/i);
    if (standaloneItalic) {
      pushSource(standaloneItalic[1]);
      continue;
    }
    const standaloneParen = trimmed.match(/^\(\s*sources?\s*:\s*(.+?)\s*\)\.?$/i);
    if (standaloneParen) {
      pushSource(standaloneParen[1]);
      continue;
    }
    const standaloneBracket = trimmed.match(/^\[\s*sources?\s*:\s*(.+?)\s*\]\.?$/i);
    if (standaloneBracket) {
      pushSource(standaloneBracket[1]);
      continue;
    }
    const standalonePlain = trimmed.match(/^(?:\*\*)?sources?(?:\*\*)?\s*:\s*(.+)$/i);
    if (standalonePlain) {
      pushSource(standalonePlain[1]);
      continue;
    }

    // Inline citations inside a bullet or paragraph line
    let cleaned = rawLine;

    cleaned = cleaned.replace(/\s*\*\(\s*sources?\s*:\s*([^)]+?)\s*\)\*/gi, (_, src: string) => {
      pushSource(src);
      return '';
    });
    cleaned = cleaned.replace(/\s*\(\s*sources?\s*:\s*([^)]+?)\s*\)/gi, (_, src: string) => {
      pushSource(src);
      return '';
    });
    cleaned = cleaned.replace(/\s*\[\s*sources?\s*:\s*([^\]]+?)\s*\]/gi, (_, src: string) => {
      pushSource(src);
      return '';
    });
    // Italic source suffix at end of line: "— *Source: Circular Title, 05 Oct 2026*"
    cleaned = cleaned.replace(/\s*[—–-]?\s*\*sources?\s*:\s*([^*]+?)\*\s*$/gi, (_, src: string) => {
      pushSource(src);
      return '';
    });

    // Clean spacing before punctuation left behind after stripping inline citation
    cleaned = cleaned
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([.,;:!?])/g, '$1')
      .replace(/[ \t]+$/g, '');

    // Skip lines that became empty bullet markers (e.g. "- ")
    if (/^\s*[-*]\s*$/.test(cleaned)) continue;

    bodyLines.push(cleaned);
  }

  const body = bodyLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { body, sources };
}
