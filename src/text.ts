// Name matching, shared by the build (which writes match keys into the search
// index) and the Worker (which turns a caller's words into the same keys).

/** Lowercase, without accents, with every run of other characters as one space. */
export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** The key two names share when they differ only in case, accents, punctuation or a leading article. */
export function matchKey(s: string): string {
  const n = normalize(s);
  const stripped = n.replace(/^(the|a|an) /, "");
  return stripped || n;
}

/**
 * Match keys for a label: the whole label, the label without its bracketed
 * part, and each side of a slash. "The Keeper / Warden" gives "keeper warden",
 * "keeper" and "warden".
 */
export function nameKeys(label: string): string[] {
  const keys: string[] = [];
  const add = (s: string) => {
    const k = matchKey(s);
    if (k && !keys.includes(k)) keys.push(k);
  };
  add(label);
  const bare = label.replace(/\([^)]*\)/g, " ");
  add(bare);
  if (bare.includes("/")) for (const part of bare.split("/")) add(part);
  return keys;
}

function trigrams(s: string): Map<string, number> {
  const padded = `  ${s} `;
  const grams = new Map<string, number>();
  for (let i = 0; i < padded.length - 2; i++) {
    const g = padded.slice(i, i + 3);
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  return grams;
}

/** Dice similarity of the trigrams of two keys, from 0 to 1. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const ga = trigrams(a);
  const gb = trigrams(b);
  let shared = 0;
  let total = 0;
  for (const [g, n] of ga) {
    total += n;
    shared += Math.min(n, gb.get(g) ?? 0);
  }
  for (const n of gb.values()) total += n;
  return total === 0 ? 0 : (2 * shared) / total;
}
