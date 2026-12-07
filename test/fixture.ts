// A small invented graph in the shape of the site's dataset file.
// Every concept, relation and quote here is made up for the tests.
// No text from the Collected Works belongs in this file.

import type { RawEdge, RawGraph, RawNode, RawReference, Release } from "../src/types";

const XV = "other-vendor-model (made-up check, PASS, 2026-01-01)";

function ref(volume: string, paragraph: number, quote: string, extra: Partial<RawReference> = {}): RawReference {
  return {
    volume,
    paragraph,
    quote,
    confidence: "high",
    verified: true,
    claim_type: "jung-asserts",
    verified_by: "some-model",
    verified_date: "2026-01-01",
    crossvendor_checked: XV,
    ...extra,
  };
}

function family(value: string | null, state = value ? "assigned" : "pending-adjudication") {
  return { value, state, by: "fixture", date: "2026-01-01" };
}

/** Twenty-eight words by a split on spaces, like the longest quotes in v3.0.1. */
export const LONG_QUOTE =
  "this made up test sentence runs on for exactly twenty eight words so that the build has one quote which a naive count would reject as too long";

export function makeFixtureGraph(): RawGraph {
  const nodes: RawNode[] = [
    { id: "the-tide", type: "Concept", label: "The tide", aliases: ["sea-change"], latin: "aestus" },
    { id: "lantern", type: "Symbol", label: "Lantern (lucerna)", latin: "lucerna" },
    { id: "harbour", type: "Motif", label: "Harbour" },
    { id: "compass", type: "Symbol", label: "Compass" },
    { id: "the-well", type: "Concept", label: "The well", vocabulary_note: "A made-up note on the well." },
    { id: "keeper", type: "Figure", label: "The Keeper / Warden", tradition: "Invented tradition" },
  ];
  for (let i = 1; i <= 24; i++) {
    const n = String(i).padStart(2, "0");
    nodes.push({ id: `stone-${n}`, type: "Substance", label: `Stone ${n}` });
  }

  const edges: RawEdge[] = [
    {
      subject: "lantern",
      relation: "symbolizes",
      object: "the-tide",
      relation_family: family("symbolization"),
      references: [
        ref("14", 10, "a made-up line in which the lantern stands for the tide"),
        ref("12", 44, "a made-up line that reports what invented alchemists said of lanterns", {
          claim_type: "jung-reports-parallel",
          confidence: "medium",
          source: "the invented alchemists",
          source_author: "the invented alchemists",
        }),
        ref("9i", 7, "a made-up line quoted from a treatise that never existed", {
          claim_type: "jung-quotes-source",
          source: "Invented Author, Made-up Treatise",
          note: "A made-up note on this reference.",
        }),
      ],
    },
    {
      subject: "the-tide",
      relation: "opposes",
      object: "lantern",
      relation_family: family("opposition"),
      references: [ref("14", 10, "a made-up line in which the tide works against the lantern")],
    },
    {
      subject: "lantern",
      relation: "guides ships toward",
      object: "harbour",
      relation_family: family(null),
      references: [ref("9ii", 300, LONG_QUOTE)],
    },
    {
      subject: "the-tide",
      relation: "fills",
      object: "harbour",
      relation_family: family(null, "no-family"),
      references: [ref("14", 120, "a made-up line in which the tide fills the harbour")],
    },
    {
      subject: "compass",
      relation: "points-to",
      object: "harbour",
      relation_family: family("dependence"),
      references: [ref("5", 5, "a made-up line about a compass and a harbour", { confidence: "high -> medium" })],
    },
    {
      subject: "keeper",
      relation: "tends",
      object: "lantern",
      relation_family: family("instrumentality"),
      references: Array.from({ length: 12 }, (_, i) =>
        ref("8", i + 1, `made-up line number ${i + 1} in which the keeper tends the lantern`),
      ),
    },
    {
      subject: "lantern",
      relation: "lights",
      object: "the-well",
      relation_family: family("psychic-effect"),
      references: [ref("16", 50, "a made-up line in which the lantern lights the well")],
    },
    {
      subject: "the-well",
      relation: "cools",
      object: "the-tide",
      relation_family: family("psychic-effect"),
      references: [
        ref("16", 51, "a made-up line in which the well cools the tide"),
        ref("16", 52, "a second made-up line in which the well cools the tide"),
      ],
    },
    {
      subject: "stone-01",
      relation: "reflects",
      object: "the-well",
      relation_family: family("symbolization"),
      references: [ref("16", 99, "a made-up line in which the first stone reflects the well")],
    },
  ];
  for (let i = 1; i <= 24; i++) {
    const n = String(i).padStart(2, "0");
    const fam = i <= 12 ? "composition" : i <= 18 ? null : "symbolization";
    edges.push({
      subject: "the-well",
      relation: "contains",
      object: `stone-${n}`,
      relation_family: family(fam),
      references: [ref("16", 100 + i, `a made-up line in which the well contains stone ${n}`)],
    });
  }

  const references = edges.reduce((sum, e) => sum + e.references.length, 0);
  return {
    _about: "An invented graph for tests.",
    _version: "v9.9.9",
    _generated: "2026-01-01",
    _counts: { nodes: nodes.length, edges: edges.length, references },
    nodes,
    edges,
  };
}

export const FIXTURE_RELEASE: Release = {
  version: "v9.9.9",
  dataset_url: "https://example.test/graph.json",
  sha256: null,
  version_doi: "10.0000/fixture.2",
  concept_doi: "10.0000/fixture.1",
  citation: "Tester, A. (2026). An invented graph (v9.9.9) [Data set]. https://doi.org/10.0000/fixture.2",
  date_released: "2026-01-01",
};

export const FIXTURE_SHA = "0".repeat(64);
