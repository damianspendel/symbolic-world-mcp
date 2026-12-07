// Turns the site's dataset file into the small data files the Worker reads.
// No network and no file system here, so the tests can run it on a fixture.

import { matchKey, nameKeys } from "../text";
import type {
  ConceptFile,
  Manifest,
  ParagraphBucketFile,
  ParagraphVolumeFile,
  RawGraph,
  RawReference,
  Ref,
  ReferencesFile,
  Release,
  RelationSummary,
  SearchEntry,
  VolumeStat,
} from "../types";
import { NO_FAMILY } from "../types";
import { compareVolumes } from "../volumes";

export class BuildError extends Error {}

// The atlas bounds a quote at 25 words by its own count of letter tokens. A
// split on spaces counts up to 28 for some quotes in v3.0.1, so the build does
// not enforce 25. These looser limits only catch a damaged file.
const MAX_QUOTE_WORDS = 40;
const MAX_QUOTE_CHARS = 400;

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;
const VOLUME_PATTERN = /^[0-9]{1,2}(i|ii)?$/;
export const PARAGRAPHS_PER_FILE = 100;

function toRef(raw: RawReference, where: string): Ref {
  if (typeof raw.volume !== "string" || !VOLUME_PATTERN.test(raw.volume)) {
    throw new BuildError(`${where}: volume ${JSON.stringify(raw.volume)} is not a volume name`);
  }
  if (!Number.isInteger(raw.paragraph) || raw.paragraph < 1) {
    throw new BuildError(`${where}: paragraph ${JSON.stringify(raw.paragraph)} is not a positive whole number`);
  }
  if (typeof raw.quote !== "string" || raw.quote.trim() === "") {
    throw new BuildError(`${where}: empty quote`);
  }
  const words = raw.quote.trim().split(/\s+/).length;
  if (words > MAX_QUOTE_WORDS || raw.quote.length > MAX_QUOTE_CHARS) {
    throw new BuildError(
      `${where}: quote of ${words} words and ${raw.quote.length} characters is far beyond the 25-word bound`,
    );
  }
  if (typeof raw.claim_type !== "string" || raw.claim_type === "") {
    throw new BuildError(`${where}: reference without a claim type`);
  }
  const ref: Ref = {
    volume: raw.volume,
    paragraph: raw.paragraph,
    quote: raw.quote,
    claim_type: raw.claim_type,
    confidence: String(raw.confidence ?? "not stated"),
    crossvendor: typeof raw.crossvendor_checked === "string" ? raw.crossvendor_checked : null,
  };
  if (typeof raw.source === "string" && raw.source.trim()) ref.source = raw.source;
  if (typeof raw.note === "string" && raw.note.trim()) ref.note = raw.note;
  return ref;
}

function bump(counter: Record<string, number>, key: string, by = 1): void {
  counter[key] = (counter[key] ?? 0) + by;
}

/**
 * Returns the data files, keyed by path relative to the data directory.
 * Throws a BuildError when the dataset file does not match the release file,
 * its own stated counts, or the shape the Worker relies on.
 */
export function transform(graph: RawGraph, release: Release, sha256: string): Map<string, unknown> {
  if (graph._version !== release.version) {
    throw new BuildError(
      `The dataset file is ${graph._version} and release.json expects ${release.version}. ` +
        `Run the release update first if the atlas has a new release.`,
    );
  }

  const labels = new Map<string, string>();
  const concepts = new Map<string, ConceptFile>();
  const types: Record<string, number> = {};
  for (const node of graph.nodes) {
    if (typeof node.id !== "string" || !ID_PATTERN.test(node.id)) {
      throw new BuildError(`Concept identifier ${JSON.stringify(node.id)} cannot be used as a file name`);
    }
    if (concepts.has(node.id)) throw new BuildError(`Concept ${node.id} appears twice`);
    labels.set(node.id, node.label);
    bump(types, node.type);
    const concept: ConceptFile = {
      id: node.id,
      label: node.label,
      type: node.type,
      aliases: node.aliases ?? [],
      reference_count: 0,
      volumes: [],
      relations: [],
      labels: { [node.id]: node.label },
    };
    if (node.latin) concept.latin = node.latin;
    if (node.tradition) concept.tradition = node.tradition;
    if (node.vocabulary_note) concept.vocabulary_note = node.vocabulary_note;
    concepts.set(node.id, concept);
  }

  const referenceFiles = new Map<string, ReferencesFile>();
  const buckets = new Map<string, ParagraphBucketFile>();
  const cited = new Map<string, Set<number>>();
  const volumeRefs: Record<string, number> = {};
  const claimTypes: Record<string, number> = {};
  const families: Record<string, number> = {};
  const seenTriples = new Set<string>();
  let relationCount = 0;
  let referenceCount = 0;

  for (const edge of graph.edges) {
    const where = `${edge.subject} ${edge.relation} ${edge.object}`;
    const subject = concepts.get(edge.subject);
    const object = concepts.get(edge.object);
    if (!subject) throw new BuildError(`${where}: no concept ${edge.subject}`);
    if (!object) throw new BuildError(`${where}: no concept ${edge.object}`);
    if (typeof edge.relation !== "string" || edge.relation.trim() === "") {
      throw new BuildError(`${where}: empty relation`);
    }
    const triple = JSON.stringify([edge.subject, edge.relation, edge.object]);
    if (seenTriples.has(triple)) throw new BuildError(`${where}: the relation appears twice`);
    seenTriples.add(triple);
    if (!Array.isArray(edge.references) || edge.references.length === 0) {
      throw new BuildError(`${where}: relation without a reference`);
    }

    const family = edge.relation_family?.value ?? null;
    const familyState = edge.relation_family?.state ?? "not stated";
    const refs = edge.references.map((r) => toRef(r, where));

    const summary: RelationSummary = {
      subject: edge.subject,
      relation: edge.relation,
      object: edge.object,
      family,
      family_state: familyState,
      references: refs.length,
      first: refs[0]!,
    };
    for (const concept of edge.subject === edge.object ? [subject] : [subject, object]) {
      concept.relations.push(summary);
      concept.reference_count += refs.length;
      concept.labels[edge.subject] = subject.label;
      concept.labels[edge.object] = object.label;
      for (const r of refs) if (!concept.volumes.includes(r.volume)) concept.volumes.push(r.volume);
    }

    let file = referenceFiles.get(edge.subject);
    if (!file) {
      file = { subject: edge.subject, relations: [] };
      referenceFiles.set(edge.subject, file);
    }
    file.relations.push({
      relation: edge.relation,
      object: edge.object,
      family,
      family_state: familyState,
      references: refs,
    });

    for (const r of refs) {
      const bucketPath = `paragraphs/${r.volume}/${Math.floor(r.paragraph / PARAGRAPHS_PER_FILE)}.json`;
      let bucket = buckets.get(bucketPath);
      if (!bucket) {
        bucket = {};
        buckets.set(bucketPath, bucket);
      }
      (bucket[String(r.paragraph)] ??= []).push({
        subject: edge.subject,
        subject_label: subject.label,
        relation: edge.relation,
        object: edge.object,
        object_label: object.label,
        family,
        reference: r,
      });
      let set = cited.get(r.volume);
      if (!set) {
        set = new Set();
        cited.set(r.volume, set);
      }
      set.add(r.paragraph);
      bump(volumeRefs, r.volume);
      bump(claimTypes, r.claim_type);
    }

    bump(families, family ?? NO_FAMILY);
    relationCount += 1;
    referenceCount += refs.length;
  }

  const stated = graph._counts;
  const written = { nodes: concepts.size, edges: relationCount, references: referenceCount };
  for (const key of ["nodes", "edges", "references"] as const) {
    if (stated?.[key] !== written[key]) {
      throw new BuildError(
        `Count mismatch: the dataset file states ${stated?.[key]} ${key} and the build wrote ${written[key]}.`,
      );
    }
  }

  const files = new Map<string, unknown>();

  const search: SearchEntry[] = [];
  for (const concept of concepts.values()) {
    concept.volumes.sort(compareVolumes);
    files.set(`concepts/${concept.id}.json`, concept);

    const keys: string[] = [];
    for (const k of [matchKey(concept.id), ...nameKeys(concept.label)]) {
      if (k && !keys.includes(k)) keys.push(k);
    }
    const otherNames: string[] = [];
    const otherKeys: string[] = [];
    for (const name of [...concept.aliases, ...(concept.latin ? [concept.latin] : [])]) {
      const k = matchKey(name);
      if (!k || keys.includes(k) || otherKeys.includes(k)) continue;
      otherNames.push(name);
      otherKeys.push(k);
    }
    search.push({
      id: concept.id,
      label: concept.label,
      type: concept.type,
      relations: concept.relations.length,
      other_names: otherNames,
      keys,
      other_keys: otherKeys,
    });
  }
  files.set("search.json", search);

  for (const [subject, file] of referenceFiles) files.set(`references/${subject}.json`, file);
  for (const [path, bucket] of buckets) files.set(path, bucket);

  const volumes: VolumeStat[] = [];
  for (const volume of [...cited.keys()].sort(compareVolumes)) {
    const paragraphs = [...cited.get(volume)!].sort((a, b) => a - b);
    const file: ParagraphVolumeFile = { volume, cited: paragraphs };
    files.set(`paragraphs/${volume}.json`, file);
    volumes.push({
      volume,
      references: volumeRefs[volume] ?? 0,
      paragraphs: paragraphs.length,
      first: paragraphs[0]!,
      last: paragraphs[paragraphs.length - 1]!,
    });
  }

  const manifest: Manifest = {
    release: graph._version,
    generated: graph._generated,
    sha256,
    counts: { concepts: concepts.size, relations: relationCount, references: referenceCount },
    types,
    claim_types: claimTypes,
    families,
    volumes,
    version_doi: release.version_doi,
    concept_doi: release.concept_doi,
    citation: release.citation,
    date_released: release.date_released,
  };
  files.set("manifest.json", manifest);

  return files;
}
