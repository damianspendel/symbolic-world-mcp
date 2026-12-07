// Finding concepts by name: ranked search, exact resolution and nearest names.

import { CONCEPT_PAGE_BASE, NODE_BASE } from "./site";
import type { Store } from "./store";
import { matchKey, similarity } from "./text";
import type { SearchEntry } from "./types";

export async function loadIndex(store: Store): Promise<SearchEntry[]> {
  const index = await store.get<SearchEntry[]>("search.json");
  if (!index) throw new Error("The search index is missing. Run the data build before starting the Worker.");
  return index;
}

export interface Ranked {
  entry: SearchEntry;
  score: number;
  /** The alternative name that matched, when the label and identifier did not. */
  via?: string;
}

function scoreKey(key: string, q: string, tokens: string[]): number {
  if (key === q) return 100;
  if (key.startsWith(`${q} `)) return 80;
  if (` ${key} `.includes(` ${q} `)) return 70;
  const words = key.split(" ");
  if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 55;
  if (key.includes(q)) return 40;
  return 0;
}

/** Concepts whose identifier, label or alternative names match the words, best first. */
export function rankSearch(index: SearchEntry[], query: string, type?: string): Ranked[] {
  const q = matchKey(query);
  if (!q) return [];
  const tokens = q.split(" ");
  const ranked: Ranked[] = [];
  for (const entry of index) {
    if (type && entry.type !== type) continue;
    let score = 0;
    for (const key of entry.keys) score = Math.max(score, scoreKey(key, q, tokens));
    let via: string | undefined;
    entry.other_keys.forEach((key, i) => {
      const s = scoreKey(key, q, tokens) - 10;
      if (s > score) {
        score = s;
        via = entry.other_names[i];
      }
    });
    if (score > 0) ranked.push(via ? { entry, score, via } : { entry, score });
  }
  return ranked.sort(
    (a, b) => b.score - a.score || b.entry.relations - a.entry.relations || a.entry.label.localeCompare(b.entry.label),
  );
}

// A swapped or doubled letter scores about 0.5. Names that merely share a
// syllable score below 0.4 and are no help to the caller.
const NEAR_ENOUGH = 0.45;

/** Concepts whose names are spelt close to the words, for when nothing matches. */
export function nearest(index: SearchEntry[], query: string, limit = 5, type?: string): SearchEntry[] {
  const q = matchKey(query);
  if (!q) return [];
  const scored: { entry: SearchEntry; s: number }[] = [];
  for (const entry of index) {
    if (type && entry.type !== type) continue;
    let s = 0;
    for (const key of entry.keys) s = Math.max(s, similarity(q, key));
    for (const key of entry.other_keys) s = Math.max(s, similarity(q, key));
    if (s >= NEAR_ENOUGH) scored.push({ entry, s });
  }
  return scored
    .sort((a, b) => b.s - a.s || b.entry.relations - a.entry.relations)
    .slice(0, limit)
    .map((x) => x.entry);
}

export type Resolution =
  | { found: true; entry: SearchEntry; exact: boolean }
  | { found: false; candidates: SearchEntry[] };

function cleanInput(input: string): string {
  let s = input.trim();
  for (const base of [CONCEPT_PAGE_BASE, NODE_BASE]) {
    if (s.startsWith(base)) s = s.slice(base.length);
  }
  return s.replace(/^\[(.*)\]$/, "$1").trim();
}

/**
 * Takes an identifier, a label or an alternative name. Resolves when exactly
 * one concept carries that name. Otherwise returns the closest candidates.
 */
export function resolveConcept(index: SearchEntry[], input: string): Resolution {
  const cleaned = cleanInput(input);
  const lowered = cleaned.toLowerCase();
  const byId = index.find((e) => e.id === lowered);
  if (byId) return { found: true, entry: byId, exact: true };

  const q = matchKey(cleaned);
  if (q) {
    const byName = index.filter((e) => e.keys.includes(q));
    if (byName.length === 1) return { found: true, entry: byName[0]!, exact: false };
    if (byName.length > 1) return { found: false, candidates: byName.slice(0, 5) };
    const byOther = index.filter((e) => e.other_keys.includes(q));
    if (byOther.length === 1) return { found: true, entry: byOther[0]!, exact: false };
    if (byOther.length > 1) return { found: false, candidates: byOther.slice(0, 5) };
  }
  const ranked = rankSearch(index, cleaned).slice(0, 5).map((r) => r.entry);
  return { found: false, candidates: ranked.length ? ranked : nearest(index, cleaned) };
}
