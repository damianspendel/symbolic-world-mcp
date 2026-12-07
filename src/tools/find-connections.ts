import { conceptName, conceptsBlock, referenceCompact, relationWithCount } from "../render";
import { loadIndex } from "../resolve";
import { answer, invalid, loadManifest, plural, type ToolResult } from "../result";
import type { Store } from "../store";
import { PAGE_SIZE, type ConceptFile, type RelationSummary } from "../types";
import { loadConcept, lookUp, resolvedNote } from "./shared";

export interface FindConnectionsArgs {
  concept_a: string;
  concept_b: string;
}

const LISTED_DIRECT = 40;
const SHARED_SHOWN = 10;

function other(rel: RelationSummary, id: string): string {
  return rel.subject === id ? rel.object : rel.subject;
}

/** The relations of a concept, by the concept at the other end. */
function byNeighbour(concept: ConceptFile): Map<string, RelationSummary[]> {
  const map = new Map<string, RelationSummary[]>();
  for (const rel of concept.relations) {
    const id = other(rel, concept.id);
    const list = map.get(id);
    if (list) list.push(rel);
    else map.set(id, [rel]);
  }
  for (const list of map.values()) list.sort((x, y) => y.references - x.references);
  return map;
}

function sum(rels: RelationSummary[]): number {
  return rels.reduce((n, r) => n + r.references, 0);
}

function leg(rels: RelationSummary[], labels: Record<string, string>): string {
  const more = rels.length > 1 ? `, and ${plural(rels.length - 1, "more relation")}` : "";
  return `${relationWithCount(rels[0]!, labels)}${more}`;
}

export async function findConnections(store: Store, args: FindConnectionsArgs): Promise<ToolResult> {
  const manifest = await loadManifest(store);
  const index = await loadIndex(store);
  const a = lookUp(manifest, index, args.concept_a, "concept_a");
  if ("stop" in a) return a.stop;
  const b = lookUp(manifest, index, args.concept_b, "concept_b");
  if ("stop" in b) return b.stop;
  if (a.entry.id === b.entry.id) {
    return invalid(
      manifest,
      `"concept_a" and "concept_b" both name ${a.entry.label} [${a.entry.id}]. Send two different concepts.`,
    );
  }

  const [fileA, fileB] = await Promise.all([loadConcept(store, a.entry.id), loadConcept(store, b.entry.id)]);
  const labels = { ...fileB.labels, ...fileA.labels };
  const nameA = conceptName(labels, fileA.id);
  const nameB = conceptName(labels, fileB.id);
  const neighboursA = byNeighbour(fileA);
  const neighboursB = byNeighbour(fileB);
  const named = new Set<string>([fileA.id, fileB.id]);

  const direct = neighboursA.get(fileB.id) ?? [];
  const directLines: string[] = [];
  if (direct.length === 0) {
    directLines.push(`No direct relation between ${nameA} and ${nameB}.`);
  } else {
    const quoted = direct.slice(0, PAGE_SIZE);
    const rest = direct.slice(PAGE_SIZE, LISTED_DIRECT);
    directLines.push(
      `${plural(direct.length, "direct relation")}, in either direction` +
        (direct.length > quoted.length
          ? `. The ${quoted.length} with the most references carry their first reference:`
          : ", each with its first reference:"),
    );
    for (const rel of quoted) directLines.push(`- ${relationWithCount(rel, labels)}`, referenceCompact(rel.first));
    if (rest.length) {
      directLines.push("Further direct relations, by name:");
      for (const rel of rest) directLines.push(`- ${relationWithCount(rel, labels)}`);
      const left = direct.length - quoted.length - rest.length;
      if (left > 0) directLines.push(`- and ${left} more`);
    }
  }

  const shared = [...neighboursA.keys()]
    .filter((id) => id !== fileB.id && neighboursB.has(id))
    .map((id) => {
      const legA = neighboursA.get(id)!;
      const legB = neighboursB.get(id)!;
      return { id, legA, legB, weak: Math.min(sum(legA), sum(legB)), all: sum(legA) + sum(legB) };
    })
    .sort((x, y) => y.weak - x.weak || y.all - x.all || x.id.localeCompare(y.id));
  const sharedLines: string[] = [];
  if (shared.length === 0) {
    sharedLines.push(`No shared concept: no concept has a relation with both.`);
  } else {
    const shown = shared.slice(0, SHARED_SHOWN);
    sharedLines.push(
      `${plural(shared.length, "shared concept")} (a concept that has a relation with both)` +
        (shared.length > shown.length
          ? `. The ${shown.length} with the most references on their weaker side:`
          : ":"),
    );
    for (const link of shown) {
      named.add(link.id);
      sharedLines.push(
        `- ${conceptName(labels, link.id)}`,
        `  ${leg(link.legA, labels)}`,
        `  ${leg(link.legB, labels)}`,
      );
    }
  }

  const nothing = direct.length === 0 && shared.length === 0;
  return answer(nothing ? "not_in_graph" : "ok", manifest, [
    resolvedNote(args.concept_a, a),
    resolvedNote(args.concept_b, b),
    nothing
      ? `Not in the graph: release ${manifest.release} connects ${nameA} and ${nameB} neither directly nor through one shared concept.`
      : `Connections between ${nameA} and ${nameB} in release ${manifest.release}.`,
    directLines.join("\n"),
    sharedLines.join("\n"),
    conceptsBlock(named),
  ]);
}
