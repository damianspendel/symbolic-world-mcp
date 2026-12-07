import type { Manifest } from "./types";
import { ATLAS_NAME, SITE } from "./site";

/**
 * ok: the lookup found something.
 * not_in_graph: the lookup ran and the graph holds nothing for it.
 * invalid_input: the input could not be read, and the text says what to send.
 */
export type Status = "ok" | "not_in_graph" | "invalid_input";

export interface ToolResult {
  status: Status;
  text: string;
}

/** The closing lines of every answer: the release, the licence and the standing of the quotations. */
export function footer(manifest: Manifest): string {
  return (
    `Source: ${ATLAS_NAME}, release ${manifest.release} (${SITE}). ` +
    `The structure is under CC BY 4.0. The quotations remain with their rights holders.`
  );
}

export function answer(status: Status, manifest: Manifest, parts: (string | null | undefined | false)[]): ToolResult {
  const body = parts.filter((p): p is string => typeof p === "string" && p !== "");
  return { status, text: [...body, footer(manifest)].join("\n\n") };
}

export function invalid(manifest: Manifest, message: string): ToolResult {
  return answer("invalid_input", manifest, [`Input not accepted: ${message}`]);
}

export async function loadManifest(store: { get<T>(path: string): Promise<T | null> }): Promise<Manifest> {
  const manifest = await store.get<Manifest>("manifest.json");
  if (!manifest) throw new Error("The data files are missing. Run the data build before starting the Worker.");
  return manifest;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "References 1 to 10 follow", or "Reference 11 follows" for a single item. */
export function span(from: number, to: number, noun: string, follows = true): string {
  const single = from === to;
  const range = single ? `${noun} ${from}` : `${noun}s ${from} to ${to}`;
  if (!follows) return range;
  return `${range} ${single ? "follows" : "follow"}`;
}

/** Reads an optional page number. Returns null when it is not a whole number from 1 up. */
export function readPage(page: unknown): number | null {
  if (page === undefined || page === null) return 1;
  return typeof page === "number" && Number.isInteger(page) && page >= 1 ? page : null;
}

export interface Page<T> {
  items: T[];
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
}

export function paginate<T>(all: T[], page: number, size: number): Page<T> | null {
  const pages = Math.max(1, Math.ceil(all.length / size));
  if (page > pages) return null;
  const start = (page - 1) * size;
  const items = all.slice(start, start + size);
  return { items, page, pages, from: start + 1, to: start + items.length, total: all.length };
}
