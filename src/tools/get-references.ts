import { conceptsBlock, familyName, referenceFull, relationLine, relationWithCount } from "../render";
import { loadIndex } from "../resolve";
import { answer, invalid, loadManifest, paginate, plural, readPage, span, type ToolResult } from "../result";
import type { Store } from "../store";
import { normalize } from "../text";
import { PAGE_SIZE, type ReferencesFile } from "../types";
import { loadConcept, lookUp, MAX_NAME_LENGTH, resolvedNote } from "./shared";

export interface GetReferencesArgs {
  subject: string;
  relation: string;
  object: string;
  page?: number;
}

const LISTED_RELATIONS = 40;

export async function getReferences(store: Store, args: GetReferencesArgs): Promise<ToolResult> {
  const manifest = await loadManifest(store);
  const page = readPage(args.page);
  if (page === null) return invalid(manifest, `"page" must be a whole number from 1 up.`);
  if (typeof args.relation !== "string" || normalize(args.relation) === "") {
    return invalid(manifest, `"relation" needs the relation name as the graph writes it, such as "symbolizes".`);
  }
  if (args.relation.length > MAX_NAME_LENGTH) {
    return invalid(manifest, `"relation" is longer than ${MAX_NAME_LENGTH} characters.`);
  }
  const index = await loadIndex(store);
  const subject = lookUp(manifest, index, args.subject, "subject");
  if ("stop" in subject) return subject.stop;
  const object = lookUp(manifest, index, args.object, "object");
  if ("stop" in object) return object.stop;

  const s = subject.entry.id;
  const o = object.entry.id;
  const concept = await loadConcept(store, s);
  const labels = concept.labels;
  labels[o] ??= object.entry.label;
  const forward = concept.relations.filter((r) => r.subject === s && r.object === o);
  const backward = s === o ? [] : concept.relations.filter((r) => r.subject === o && r.object === s);
  const wanted = normalize(args.relation);
  const match =
    forward.find((r) => r.relation === args.relation) ?? forward.find((r) => normalize(r.relation) === wanted);
  const notes = [resolvedNote(args.subject, subject), resolvedNote(args.object, object)];
  const sName = `${subject.entry.label} [${s}]`;
  const oName = `${object.entry.label} [${o}]`;

  if (!match) {
    if (forward.length + backward.length === 0) {
      return answer("not_in_graph", manifest, [
        ...notes,
        `Not in the graph: release ${manifest.release} holds no relation between ${sName} and ${oName}, in either direction.`,
        conceptsBlock([s, o]),
      ]);
    }
    const reversed = backward.find((r) => normalize(r.relation) === wanted);
    const between = [...forward, ...backward];
    const listed = between.slice(0, LISTED_RELATIONS);
    return answer("not_in_graph", manifest, [
      ...notes,
      `Not in the graph: release ${manifest.release} holds no relation "${args.relation.trim()}" from ${sName} to ${oName}.`,
      reversed ? `The relation exists in the other direction: ${relationWithCount(reversed, labels)}.` : null,
      [
        `Relations the graph holds between the two concepts (${between.length}):`,
        ...listed.map((r) => `- ${relationWithCount(r, labels)}`),
        ...(between.length > listed.length ? [`- and ${between.length - listed.length} more`] : []),
      ].join("\n"),
      conceptsBlock([s, o]),
    ]);
  }

  const file = await store.get<ReferencesFile>(`references/${s}.json`);
  const entry = file?.relations.find((r) => r.relation === match.relation && r.object === o);
  if (!entry) throw new Error(`The references of ${s} ${match.relation} ${o} are missing from the data files.`);
  const paged = paginate(entry.references, page, PAGE_SIZE);
  if (!paged) {
    const pages = Math.ceil(entry.references.length / PAGE_SIZE);
    return invalid(
      manifest,
      `page ${page} does not exist. The ${plural(entry.references.length, "reference")} of this relation fill ${plural(pages, "page")}.`,
    );
  }

  return answer("ok", manifest, [
    ...notes,
    [
      relationLine(match, labels),
      `Relation family: ${familyName(entry.family)} (state: ${entry.family_state}).`,
      `${plural(paged.total, "reference")}. ${span(paged.from, paged.to, "Reference")} (page ${paged.page} of ${paged.pages}).`,
    ].join("\n"),
    paged.items.map((ref, i) => `${paged.from + i}. ${referenceFull(ref)}`).join("\n"),
    conceptsBlock([s, o]),
  ]);
}
