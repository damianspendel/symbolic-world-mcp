import { searchLine } from "../render";
import { resolveConcept } from "../resolve";
import { answer, invalid, type ToolResult } from "../result";
import type { Store } from "../store";
import type { ConceptFile, Manifest, SearchEntry } from "../types";

export const MAX_NAME_LENGTH = 200;

/** A plain "not in the graph" answer for a concept name, with the nearest names. */
export function unknownConcept(manifest: Manifest, input: string, candidates: SearchEntry[]): ToolResult {
  return answer("not_in_graph", manifest, [
    `Not in the graph: no concept is named "${input.trim()}" in release ${manifest.release}.`,
    candidates.length
      ? ["Nearest concepts:", ...candidates.map((e, i) => searchLine(e, i + 1))].join("\n")
      : "No concept has a similar name.",
  ]);
}

export type Lookup = { entry: SearchEntry; exact: boolean } | { stop: ToolResult };

/** Reads a concept argument. Returns the concept, or the answer to give when there is none. */
export function lookUp(manifest: Manifest, index: SearchEntry[], input: unknown, parameter: string): Lookup {
  if (typeof input !== "string" || input.trim() === "") {
    return { stop: invalid(manifest, `"${parameter}" needs a concept identifier or name, such as "anima".`) };
  }
  if (input.length > MAX_NAME_LENGTH) {
    return { stop: invalid(manifest, `"${parameter}" is longer than ${MAX_NAME_LENGTH} characters.`) };
  }
  const resolution = resolveConcept(index, input);
  if (!resolution.found) return { stop: unknownConcept(manifest, input, resolution.candidates) };
  return { entry: resolution.entry, exact: resolution.exact };
}

/** A line that says which concept a name was taken for, when the input was not the identifier itself. */
export function resolvedNote(input: string, lookup: { entry: SearchEntry; exact: boolean }): string | null {
  return lookup.exact ? null : `Read "${input.trim()}" as ${lookup.entry.label} [${lookup.entry.id}].`;
}

export async function loadConcept(store: Store, id: string): Promise<ConceptFile> {
  const concept = await store.get<ConceptFile>(`concepts/${id}.json`);
  if (!concept) throw new Error(`The data file for concept ${id} is missing.`);
  return concept;
}
