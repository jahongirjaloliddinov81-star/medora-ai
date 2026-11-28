/** Text helpers for multilingual red-flag matching (en / uz / ru). */

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ʻʼ’`´‘]/g, "'")
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

const NEG_BEFORE = /(?:^|\s)(no|not|never|without|denies|deny|don't|dont|do not|doesn't|didn't|isn't|нет|не|без|никакой|никакая|никаких)(\s|$)/;
const NEG_AFTER = /^(\S*\s*(yo'q|yoq|emas|sezmayapman|sezilmayapti))/;

/**
 * True when any pattern matches the text and that match is not obviously negated
 * ("no chest pain", "нет боли в груди", "ko'krak og'rig'i yo'q").
 * Negation handling is intentionally narrow: when unsure, we treat it as a match.
 */
export function matchesAny(text: string, patterns: RegExp[]): boolean {
  for (const p of patterns) {
    const re = new RegExp(p.source, p.flags.includes("g") ? p.flags : p.flags + "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const before = text.slice(Math.max(0, m.index - 24), m.index);
      const lastWords = before.split(/[.,;!?]/).pop() ?? "";
      const after = text.slice(m.index + m[0].length, m.index + m[0].length + 20);
      const negated = NEG_BEFORE.test(lastWords.split(" ").slice(-3).join(" ")) || NEG_AFTER.test(after);
      if (!negated) return true;
      if (m[0].length === 0) re.lastIndex++;
    }
  }
  return false;
}
