import { describe, expect, it } from "vitest";
import { BuildError, transform } from "../src/build/transform";
import type {
  ConceptFile,
  Manifest,
  ParagraphBucketFile,
  ParagraphVolumeFile,
  ReferencesFile,
  SearchEntry,
} from "../src/types";
import { FIXTURE_RELEASE, FIXTURE_SHA, LONG_QUOTE, makeFixtureGraph } from "./fixture";

function build() {
  return transform(makeFixtureGraph(), FIXTURE_RELEASE, FIXTURE_SHA);
}

describe("transform", () => {
  it("writes one file per concept, a search index and a manifest", () => {
    const files = build();
    const manifest = files.get("manifest.json") as Manifest;
    expect(manifest.release).toBe("v9.9.9");
    expect(manifest.counts).toEqual({ concepts: 30, relations: 33, references: 47 });
    expect(manifest.sha256).toBe(FIXTURE_SHA);
    expect(manifest.version_doi).toBe("10.0000/fixture.2");
    expect(manifest.citation).toContain("An invented graph");

    const conceptFiles = [...files.keys()].filter((k) => k.startsWith("concepts/"));
    expect(conceptFiles).toHaveLength(30);

    const search = files.get("search.json") as SearchEntry[];
    expect(search).toHaveLength(30);
    const tide = search.find((e) => e.id === "the-tide")!;
    expect(tide.relations).toBe(4);
    expect(tide.keys).toContain("tide");
    expect(tide.other_names).toEqual(["sea-change", "aestus"]);
    expect(tide.other_keys).toEqual(["sea change", "aestus"]);
  });

  it("puts a relation in the files of both its concepts, with its first reference", () => {
    const files = build();
    const lantern = files.get("concepts/lantern.json") as ConceptFile;
    const tide = files.get("concepts/the-tide.json") as ConceptFile;
    for (const concept of [lantern, tide]) {
      const rel = concept.relations.find((r) => r.subject === "lantern" && r.relation === "symbolizes");
      expect(rel).toBeDefined();
      expect(rel!.references).toBe(3);
      expect(rel!.family).toBe("symbolization");
      expect(rel!.first.volume).toBe("14");
      expect(rel!.first.paragraph).toBe(10);
      expect(rel!.first.claim_type).toBe("jung-asserts");
    }
    expect(lantern.labels["the-tide"]).toBe("The tide");
    expect(lantern.labels["lantern"]).toBe("Lantern (lucerna)");
    expect(lantern.reference_count).toBe(3 + 1 + 1 + 12 + 1);
    expect(lantern.volumes).toEqual(["8", "9i", "9ii", "12", "14", "16"]);
  });

  it("keeps the family null for relations without one", () => {
    const files = build();
    const harbour = files.get("concepts/harbour.json") as ConceptFile;
    const guides = harbour.relations.find((r) => r.relation === "guides ships toward")!;
    expect(guides.family).toBeNull();
    expect(guides.family_state).toBe("pending-adjudication");
    const manifest = files.get("manifest.json") as Manifest;
    expect(manifest.families.none).toBe(2 + 6);
    expect(manifest.families.composition).toBe(12);
  });

  it("writes every reference of a relation into the subject's references file", () => {
    const files = build();
    const refs = files.get("references/lantern.json") as ReferencesFile;
    const symbolizes = refs.relations.find((r) => r.relation === "symbolizes" && r.object === "the-tide")!;
    expect(symbolizes.references).toHaveLength(3);
    const reported = symbolizes.references[1]!;
    expect(reported.claim_type).toBe("jung-reports-parallel");
    expect(reported.source).toBe("the invented alchemists");
    expect(reported.confidence).toBe("medium");
    expect(reported.crossvendor).toContain("PASS");
    const quoted = symbolizes.references[2]!;
    expect(quoted.note).toBe("A made-up note on this reference.");
    // Internal provenance fields stay out of the data files.
    expect(Object.keys(reported).sort()).toEqual(
      ["claim_type", "confidence", "crossvendor", "paragraph", "quote", "source", "volume"].sort(),
    );
  });

  it("indexes references by volume and paragraph", () => {
    const files = build();
    const vol14 = files.get("paragraphs/14.json") as ParagraphVolumeFile;
    expect(vol14.cited).toEqual([10, 120]);
    const bucket = files.get("paragraphs/14/0.json") as ParagraphBucketFile;
    expect(bucket["10"]).toHaveLength(2);
    expect(bucket["10"]![0]!.subject_label).toBeTruthy();
    const second = files.get("paragraphs/14/1.json") as ParagraphBucketFile;
    expect(second["120"]).toHaveLength(1);
    const manifest = files.get("manifest.json") as Manifest;
    expect(manifest.volumes.map((v) => v.volume)).toEqual(["5", "8", "9i", "9ii", "12", "14", "16"]);
    expect(manifest.volumes.find((v) => v.volume === "8")).toEqual({
      volume: "8",
      references: 12,
      paragraphs: 12,
      first: 1,
      last: 12,
    });
  });

  it("passes a 28-word quote through unchanged", () => {
    expect(LONG_QUOTE.split(" ")).toHaveLength(28);
    const files = build();
    const refs = files.get("references/lantern.json") as ReferencesFile;
    const guides = refs.relations.find((r) => r.relation === "guides ships toward")!;
    expect(guides.references[0]!.quote).toBe(LONG_QUOTE);
  });

  it("stops when the dataset version differs from the release file", () => {
    const graph = makeFixtureGraph();
    graph._version = "v9.9.8";
    expect(() => transform(graph, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(BuildError);
    expect(() => transform(graph, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/v9\.9\.8.*v9\.9\.9/);
  });

  it("stops when the counts differ from the counts the dataset states", () => {
    for (const key of ["nodes", "edges", "references"] as const) {
      const graph = makeFixtureGraph();
      graph._counts[key] += 1;
      expect(() => transform(graph, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/count/i);
    }
  });

  it("stops on a quote far beyond the bound, which means a damaged file", () => {
    const graph = makeFixtureGraph();
    graph.edges[0]!.references[0]!.quote = Array.from({ length: 60 }, () => "word").join(" ");
    expect(() => transform(graph, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/quote/i);
  });

  it("stops on an empty quote, a relation to an unknown concept, or a repeated relation", () => {
    const empty = makeFixtureGraph();
    empty.edges[0]!.references[0]!.quote = "  ";
    expect(() => transform(empty, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/quote/i);

    const dangling = makeFixtureGraph();
    dangling.edges[0]!.object = "nowhere";
    expect(() => transform(dangling, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/nowhere/);

    const repeated = makeFixtureGraph();
    repeated.edges.push({ ...repeated.edges[0]! });
    repeated._counts.edges += 1;
    repeated._counts.references += repeated.edges[0]!.references.length;
    expect(() => transform(repeated, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/twice/i);
  });

  it("refuses an identifier that could not be a file name", () => {
    const graph = makeFixtureGraph();
    graph.nodes[0]!.id = "../escape";
    expect(() => transform(graph, FIXTURE_RELEASE, FIXTURE_SHA)).toThrow(/identifier/i);
  });
});
