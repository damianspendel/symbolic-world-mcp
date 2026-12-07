import {
  addresses,
  conceptsBlock,
  familyName,
  referenceCompact,
  relationWithCount,
  volumeList,
} from "../render";
import { loadIndex } from "../resolve";
import { answer, invalid, loadManifest, paginate, plural, readPage, span, type ToolResult } from "../result";
import type { Store } from "../store";
import { NO_FAMILY, PAGE_SIZE, type RelationSummary } from "../types";
import { loadConcept, lookUp, resolvedNote } from "./shared";

export interface GetConceptArgs {
  concept: string;
  family?: string;
  page?: number;
}

const NO_FAMILY_WORDS = new Set(["none", "no family", "no relation family", "unsorted", "null"]);

function familyKey(rel: RelationSummary): string {
  return rel.family ?? NO_FAMILY;
}

export async function getConcept(store: Store, args: GetConceptArgs): Promise<ToolResult> {
  const manifest = await loadManifest(store);
  const page = readPage(args.page);
  if (page === null) return invalid(manifest, `"page" must be a whole number from 1 up.`);
  const index = await loadIndex(store);
  const lookup = lookUp(manifest, index, args.concept, "concept");
  if ("stop" in lookup) return lookup.stop;

  const concept = await loadConcept(store, lookup.entry.id);
  const name = `${concept.label} [${concept.id}]`;

  // Families by size, the group without a family last. Within a family, the
  // relations with the most references first.
  const perFamily = new Map<string, RelationSummary[]>();
  for (const rel of concept.relations) {
    const key = familyKey(rel);
    const list = perFamily.get(key);
    if (list) list.push(rel);
    else perFamily.set(key, [rel]);
  }
  const familyOrder = [...perFamily.keys()].sort((a, b) => {
    if ((a === NO_FAMILY) !== (b === NO_FAMILY)) return a === NO_FAMILY ? 1 : -1;
    return perFamily.get(b)!.length - perFamily.get(a)!.length || a.localeCompare(b);
  });
  const familySummary = familyOrder.map((f) => `${familyName(f)} ${perFamily.get(f)!.length}`).join(", ");

  let chosen: string | null = null;
  if (args.family !== undefined) {
    const wanted = String(args.family).trim().toLowerCase();
    chosen = NO_FAMILY_WORDS.has(wanted) ? NO_FAMILY : wanted;
    if (!perFamily.has(chosen)) {
      return answer("not_in_graph", manifest, [
        `Not in the graph: ${name} has no relation in a family named "${String(args.family).trim()}" in release ${manifest.release}.`,
        `Its relations per family: ${familySummary}. The group without a family is named "none".`,
      ]);
    }
  }

  const ordered = (chosen ? [chosen] : familyOrder).flatMap((f) =>
    [...perFamily.get(f)!].sort((a, b) => b.references - a.references),
  );
  const paged = paginate(ordered, page, PAGE_SIZE);
  if (!paged) {
    const pages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
    return invalid(
      manifest,
      `page ${page} does not exist. These ${plural(ordered.length, "relation")} of ${name} fill ${plural(pages, "page")}.`,
    );
  }

  const header = [`${name}, ${concept.type}.`];
  const otherNames = [...concept.aliases];
  if (otherNames.length) header.push(`Other names: ${otherNames.join("; ")}.`);
  if (concept.latin) header.push(`Latin: ${concept.latin}.`);
  if (concept.tradition) header.push(`Tradition: ${concept.tradition}.`);
  if (concept.vocabulary_note) header.push(`Vocabulary note: ${concept.vocabulary_note}`);
  header.push(
    `${plural(concept.relations.length, "relation")} with ${plural(concept.reference_count, "reference")}, in ${volumeList(concept.volumes)}.`,
  );
  header.push(`Addresses: ${addresses(concept.id)}`);

  const scope = !chosen ? "" : chosen === NO_FAMILY ? " without a relation family" : ` in the family ${familyName(chosen)}`;
  const lines: string[] = [
    `${span(paged.from, paged.to, "Relation", false)} of ${paged.total}${scope} (page ${paged.page} of ${paged.pages}), ` +
      `grouped by relation family, each with its first reference:`,
  ];
  let current: string | null = null;
  const named = new Set<string>();
  for (const rel of paged.items) {
    const key = familyKey(rel);
    if (key !== current) {
      lines.push("", `${familyName(key)}`);
      current = key;
    }
    lines.push(`- ${relationWithCount(rel, concept.labels)}`, referenceCompact(rel.first));
    named.add(rel.subject).add(rel.object);
  }
  named.delete(concept.id);

  return answer("ok", manifest, [
    resolvedNote(args.concept, lookup),
    header.join("\n"),
    `Relations per family: ${familySummary}.`,
    lines.join("\n"),
    named.size ? conceptsBlock(named) : null,
  ]);
}
