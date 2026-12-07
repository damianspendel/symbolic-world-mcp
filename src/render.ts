// Turns references, relations and concepts into the text of an answer.

import { conceptPage, permanentId } from "./site";
import type { Ref, RelationSummary, SearchEntry } from "./types";
import { NO_FAMILY } from "./types";
import { plural } from "./result";

const CLAIM_TYPES: Record<string, { label: string; meaning: string; short: string; own: boolean }> = {
  "jung-asserts": {
    label: "Jung asserts",
    meaning: "Jung states it in his own voice",
    short: "his own voice",
    own: true,
  },
  "jung-reports-parallel": {
    label: "Jung reports a parallel",
    meaning: "Jung reports it as the doctrine of another tradition or author",
    short: "the doctrine of another tradition or author",
    own: false,
  },
  "jung-quotes-source": {
    label: "Jung quotes a source",
    meaning: "it rests on a source that Jung quotes",
    short: "the passage rests on a source Jung quotes",
    own: false,
  },
};

export function claimTypeLabel(type: string): string {
  return CLAIM_TYPES[type]?.label ?? type;
}

export function claimTypeMeaning(type: string): string {
  const known = CLAIM_TYPES[type];
  if (!known) return "a claim type this connector has no description for";
  return known.own ? known.meaning : `${known.meaning}, so it is not Jung's own claim`;
}

/**
 * The claim type as it stands before every quote. Anything other than Jung's
 * own assertion is marked as not his own claim, an unknown type included.
 */
export function claimType(type: string): string {
  const known = CLAIM_TYPES[type];
  if (!known) return `${type} (claim type as the dataset states it, not confirmed as Jung's own claim)`;
  return known.own ? `${known.label} (${known.short})` : `${known.label} (${known.short}, not Jung's own claim)`;
}

function sentence(s: string): string {
  const t = s.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/** Volume, paragraph, claim type and source: the part of a reference that must come with its quote. */
export function referenceHead(ref: Ref): string {
  const source = ref.source ? ` Source: ${sentence(ref.source)}` : "";
  return `CW ${ref.volume}, par. ${ref.paragraph}. ${claimType(ref.claim_type)}.${source}`;
}

export function referenceCompact(ref: Ref, indent = "  "): string {
  return `${indent}${referenceHead(ref)} Quote: "${ref.quote}"`;
}

export function referenceFull(ref: Ref, indent = "   "): string {
  const lines = [
    referenceHead(ref),
    `${indent}Quote: "${ref.quote}"`,
    `${indent}Confidence: ${ref.confidence}. Cross-vendor check: ${ref.crossvendor ? sentence(ref.crossvendor) : "none recorded."}`,
  ];
  if (ref.note) lines.push(`${indent}Note: ${sentence(ref.note)}`);
  return lines.join("\n");
}

export function conceptName(labels: Record<string, string>, id: string): string {
  return `${labels[id] ?? id} [${id}]`;
}

export function relationLine(
  rel: { subject: string; relation: string; object: string },
  labels: Record<string, string>,
): string {
  return `${conceptName(labels, rel.subject)} ${rel.relation} ${conceptName(labels, rel.object)}`;
}

export function relationWithCount(rel: RelationSummary, labels: Record<string, string>): string {
  return `${relationLine(rel, labels)} (${plural(rel.references, "reference")})`;
}

export function familyName(family: string | null): string {
  return family === null || family === NO_FAMILY ? "no relation family" : family;
}

export function addresses(id: string): string {
  return `page ${conceptPage(id)} | permanent identifier ${permanentId(id)}`;
}

/** Page address and permanent identifier of every concept an answer names. */
export function conceptsBlock(ids: Iterable<string>): string {
  const unique = [...new Set(ids)];
  return ["Concepts named above:", ...unique.map((id) => `- ${id}: ${addresses(id)}`)].join("\n");
}

export function searchLine(entry: SearchEntry, n: number, via?: string): string {
  const lines = [
    `${n}. ${entry.label} [${entry.id}], ${entry.type}, ${plural(entry.relations, "relation")}`,
    `   ${addresses(entry.id)}`,
  ];
  if (via) lines.splice(1, 0, `   Other name matched: ${via}`);
  return lines.join("\n");
}

export function volumeList(volumes: readonly string[]): string {
  return `CW ${volumes.join(", ")}`;
}
