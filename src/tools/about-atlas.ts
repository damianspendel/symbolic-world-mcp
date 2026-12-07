import { claimTypeLabel, claimTypeMeaning, volumeList } from "../render";
import { answer, loadManifest, type ToolResult } from "../result";
import { ATLAS_NAME, CONNECTOR_NAME, CONTACT, DATASET_URL, METHOD_PAGE, SITE, SPARQL_PAGE } from "../site";
import type { Store } from "../store";
import { NO_FAMILY } from "../types";

export async function aboutAtlas(store: Store): Promise<ToolResult> {
  const m = await loadManifest(store);
  const types = Object.entries(m.types)
    .sort((x, y) => y[1] - x[1])
    .map(([t, n]) => `${t} ${n}`)
    .join(", ");
  const claimTypes = Object.entries(m.claim_types)
    .sort((x, y) => y[1] - x[1])
    .map(([t, n]) => `- ${claimTypeLabel(t)} (${n} references): ${claimTypeMeaning(t)}.`);
  const withoutFamily = m.families[NO_FAMILY] ?? 0;
  const familyNames = Object.keys(m.families).filter((f) => f !== NO_FAMILY);

  return answer("ok", m, [
    `${CONNECTOR_NAME} gives read-only access to ${ATLAS_NAME}, a knowledge graph of C. G. Jung's Collected Works. ` +
      `Each relation links two concepts and cites one or more paragraphs of the Collected Works, each with a short quotation.`,
    [
      `Release: ${m.release}, dataset generated ${m.generated}.`,
      `Size: ${m.counts.concepts} concepts, ${m.counts.relations} relations, ${m.counts.references} references.`,
      `Concept types: ${types}.`,
      `Volumes covered: ${volumeList(m.volumes.map((v) => v.volume))}. The release holds nothing for other volumes.`,
      `References per volume: ${m.volumes.map((v) => `CW ${v.volume}: ${v.references}`).join("; ")}.`,
      `Relation families: ${m.counts.relations - withoutFamily} relations fall in ${familyNames.length} families, and ${withoutFamily} have no family.`,
    ].join("\n"),
    ["Claim types, which say whose claim a quoted passage is:", ...claimTypes].join("\n"),
    `Checks: every reference in this release is marked verified in the dataset, so answers do not repeat that flag. ` +
      `Each reference states its confidence and its cross-vendor check, a second reading by a model from another vendor. ` +
      `Method: ${METHOD_PAGE}`,
    [
      `Licence: the structure, relations, claim typing and metadata are under CC BY 4.0. ` +
        `That licence does not cover the quotations from the Collected Works, which remain with their rights holders.`,
      `Citation: ${m.citation}`,
      `DOI of this release: https://doi.org/${m.version_doi}`,
      `DOI of all versions: https://doi.org/${m.concept_doi}`,
    ].join("\n"),
    [
      `Site: ${SITE}`,
      `Dataset file: ${DATASET_URL}`,
      `Query service (SPARQL): ${SPARQL_PAGE}`,
      `Removal requests for a quotation: ${CONTACT}`,
    ].join("\n"),
  ]);
}
