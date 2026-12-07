// Shapes of the dataset file (graph.json) as published by the site.

export interface RawReference {
  volume: string;
  paragraph: number;
  quote: string;
  confidence: string;
  verified: boolean;
  claim_type: string;
  crossvendor_checked?: string;
  source?: string;
  note?: string;
  [key: string]: unknown;
}

export interface RawEdge {
  subject: string;
  relation: string;
  object: string;
  references: RawReference[];
  relation_family: { value: string | null; state: string; [key: string]: unknown };
  [key: string]: unknown;
}

export interface RawNode {
  id: string;
  type: string;
  label: string;
  aliases?: string[];
  latin?: string;
  tradition?: string;
  vocabulary_note?: string;
  [key: string]: unknown;
}

export interface RawGraph {
  _version: string;
  _generated: string;
  _counts: { nodes: number; edges: number; references: number };
  nodes: RawNode[];
  edges: RawEdge[];
  [key: string]: unknown;
}

// release.json: the release the build expects, with the facts the dataset file lacks.

export interface Release {
  version: string;
  dataset_url: string;
  sha256: string | null;
  version_doi: string;
  concept_doi: string;
  citation: string;
  date_released: string;
}

// Shapes of the data files the build writes and the Worker reads.

export interface Ref {
  volume: string;
  paragraph: number;
  quote: string;
  claim_type: string;
  confidence: string;
  crossvendor: string | null;
  source?: string;
  note?: string;
}

export interface RelationSummary {
  subject: string;
  relation: string;
  object: string;
  family: string | null;
  family_state: string;
  references: number;
  first: Ref;
}

export interface ConceptFile {
  id: string;
  label: string;
  type: string;
  aliases: string[];
  latin?: string;
  tradition?: string;
  vocabulary_note?: string;
  reference_count: number;
  volumes: string[];
  relations: RelationSummary[];
  /** Labels of this concept and of every concept it has a relation with. */
  labels: Record<string, string>;
}

export interface ReferencesFile {
  subject: string;
  relations: {
    relation: string;
    object: string;
    family: string | null;
    family_state: string;
    references: Ref[];
  }[];
}

export interface ParagraphVolumeFile {
  volume: string;
  /** Every paragraph of this volume that some reference cites, ascending. */
  cited: number[];
}

export interface ParagraphEntry {
  subject: string;
  subject_label: string;
  relation: string;
  object: string;
  object_label: string;
  family: string | null;
  reference: Ref;
}

/** Keyed by paragraph number. One file holds one hundred paragraphs. */
export type ParagraphBucketFile = Record<string, ParagraphEntry[]>;

export interface SearchEntry {
  id: string;
  label: string;
  type: string;
  /** Number of relations the concept takes part in. */
  relations: number;
  /** Alternative names as the dataset writes them (aliases and Latin name). */
  other_names: string[];
  /** Match keys from the identifier and the label. */
  keys: string[];
  /** Match keys from the alternative names. */
  other_keys: string[];
}

export interface VolumeStat {
  volume: string;
  references: number;
  paragraphs: number;
  first: number;
  last: number;
}

export interface Manifest {
  release: string;
  generated: string;
  sha256: string;
  counts: { concepts: number; relations: number; references: number };
  types: Record<string, number>;
  claim_types: Record<string, number>;
  /** Relations per family. Relations without a family are under "none". */
  families: Record<string, number>;
  volumes: VolumeStat[];
  version_doi: string;
  concept_doi: string;
  citation: string;
  date_released: string;
}

export const NO_FAMILY = "none";
export const PAGE_SIZE = 10;
