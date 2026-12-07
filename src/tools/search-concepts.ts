import { searchLine } from "../render";
import { loadIndex, nearest, rankSearch } from "../resolve";
import { answer, invalid, loadManifest, plural, type ToolResult } from "../result";
import type { Store } from "../store";
import { matchKey } from "../text";

export const SEARCH_MAX = 20;
export const SEARCH_DEFAULT = 10;
export const QUERY_MAX_LENGTH = 100;

export interface SearchArgs {
  query: string;
  type?: string;
  limit?: number;
}

export async function searchConcepts(store: Store, args: SearchArgs): Promise<ToolResult> {
  const manifest = await loadManifest(store);
  const { query } = args;
  if (typeof query !== "string" || matchKey(query) === "") {
    return invalid(manifest, `"query" needs a word or name to look for, such as "shadow" or "coniunctio".`);
  }
  if (query.length > QUERY_MAX_LENGTH) {
    return invalid(manifest, `"query" is longer than ${QUERY_MAX_LENGTH} characters. Send a word or a short name.`);
  }
  const limit = args.limit ?? SEARCH_DEFAULT;
  if (!Number.isInteger(limit) || limit < 1 || limit > SEARCH_MAX) {
    return invalid(manifest, `"limit" must be a whole number from 1 to ${SEARCH_MAX}.`);
  }
  const types = Object.keys(manifest.types);
  let type: string | undefined;
  if (args.type !== undefined) {
    type = types.find((t) => t.toLowerCase() === String(args.type).trim().toLowerCase());
    if (!type) return invalid(manifest, `"type" must be one of: ${types.join(", ")}.`);
  }

  const index = await loadIndex(store);
  const shown = query.trim();
  const what = type ? `concept of type ${type}` : "concept";
  const ranked = rankSearch(index, query, type);

  if (ranked.length === 0) {
    const others = type ? rankSearch(index, query).slice(0, 5) : [];
    const near = others.length ? [] : nearest(index, query, 5, type);
    return answer("not_in_graph", manifest, [
      `No ${what} matches "${shown}" in release ${manifest.release}.`,
      others.length
        ? ["Matches of other types:", ...others.map((r, i) => searchLine(r.entry, i + 1, r.via))].join("\n")
        : near.length
          ? ["Nearest names:", ...near.map((e, i) => searchLine(e, i + 1))].join("\n")
          : "No concept has a similar name.",
    ]);
  }

  const page = ranked.slice(0, limit);
  const head =
    ranked.length > page.length
      ? `${plural(ranked.length, what)} match "${shown}" in release ${manifest.release}. ` +
        `The ${page.length} closest follow, by closeness of the name and then by number of relations.`
      : `${plural(ranked.length, `${what} matches`, `${what}s match`)} "${shown}" in release ${manifest.release}.`;
  return answer("ok", manifest, [head, page.map((r, i) => searchLine(r.entry, i + 1, r.via)).join("\n")]);
}
