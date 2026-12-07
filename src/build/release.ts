// The facts of a release that the dataset file lacks, read from the atlas's
// CITATION.cff at the release tag and from the Zenodo record.

import type { Release } from "../types";

export interface CitationFile {
  title: string;
  version: string;
  date_released: string;
  concept_doi: string;
  author: string;
}

function unquote(s: string): string {
  return s.trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
}

/** A top-level scalar of the file. Indented keys, such as those under "references", do not match. */
function field(text: string, key: string): string {
  const m = new RegExp(`^${key}:[ \\t]*(.+)$`, "m").exec(text);
  if (!m) throw new Error(`CITATION.cff has no top-level "${key}"`);
  return unquote(m[1]!);
}

export function parseCitationFile(text: string): CitationFile {
  const authors = /^authors:\n((?:[ \t]+.*\n?)+)/m.exec(text)?.[1] ?? "";
  const family = /family-names:[ \t]*(.+)/.exec(authors)?.[1];
  const given = /given-names:[ \t]*(.+)/.exec(authors)?.[1];
  if (!family || !given) throw new Error(`CITATION.cff has no author with family-names and given-names`);
  return {
    title: field(text, "title"),
    version: field(text, "version"),
    date_released: field(text, "date-released"),
    concept_doi: field(text, "doi"),
    author: `${unquote(family)}, ${unquote(given)}`,
  };
}

export function composeCitation(cff: CitationFile, version: string, versionDoi: string): string {
  const year = cff.date_released.slice(0, 4);
  return `${cff.author} (${year}). ${cff.title} (${version}) [Data set]. Zenodo. https://doi.org/${versionDoi}`;
}

export function releaseFrom(cff: CitationFile, version: string, versionDoi: string, datasetUrl: string): Release {
  if (`v${cff.version}` !== version) {
    throw new Error(`CITATION.cff at ${version} states version ${cff.version}. The tag and the file disagree.`);
  }
  return {
    version,
    dataset_url: datasetUrl,
    // The next data build records the checksum of the file it fetches.
    sha256: null,
    version_doi: versionDoi,
    concept_doi: cff.concept_doi,
    citation: composeCitation(cff, version, versionDoi),
    date_released: cff.date_released,
  };
}

/** Picks the DOI of one version out of Zenodo's list of all versions of a record. */
export function findVersionDoi(response: unknown, version: string, conceptDoi: string): string | null {
  const hits = (response as { hits?: { hits?: unknown[] } })?.hits?.hits ?? [];
  const bare = version.replace(/^v/, "");
  for (const hit of hits as { doi?: string; conceptdoi?: string; metadata?: { version?: string } }[]) {
    if (hit.conceptdoi !== conceptDoi) continue;
    const v = hit.metadata?.version?.replace(/^v/, "");
    if (v === bare && typeof hit.doi === "string") return hit.doi;
  }
  return null;
}
