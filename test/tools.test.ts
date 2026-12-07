import { describe, expect, it } from "vitest";
import { aboutAtlas } from "../src/tools/about-atlas";
import { findByParagraph } from "../src/tools/find-by-paragraph";
import { findConnections } from "../src/tools/find-connections";
import { getConcept } from "../src/tools/get-concept";
import { getReferences } from "../src/tools/get-references";
import { searchConcepts } from "../src/tools/search-concepts";
import { span } from "../src/result";
import { fixtureStore, quoteCount } from "./helpers";

const store = fixtureStore();

function expectFooter(text: string) {
  expect(text).toContain("release v9.9.9");
  expect(text).toContain("CC BY 4.0");
  expect(text).toContain("rights holders");
}

describe("span", () => {
  it("names a range, and a single item in the singular", () => {
    expect(span(1, 10, "Reference")).toBe("References 1 to 10 follow");
    expect(span(11, 11, "Reference")).toBe("Reference 11 follows");
    expect(span(381, 387, "Relation", false)).toBe("Relations 381 to 387");
    expect(span(71, 71, "Relation", false)).toBe("Relation 71");
  });
});

describe("search_concepts", () => {
  it("finds a concept by a word of its label and gives both addresses", async () => {
    const r = await searchConcepts(store, { query: "tide" });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("The tide [the-tide]");
    expect(r.text).toContain("Concept");
    expect(r.text).toContain("4 relations");
    expect(r.text).toContain("https://symbolicworld.observer/concept-the-tide");
    expect(r.text).toContain("https://w3id.org/symbolicworld/node/the-tide");
    expectFooter(r.text);
  });

  it("finds a concept by an alternative name and by its Latin name", async () => {
    const alias = await searchConcepts(store, { query: "Sea change" });
    expect(alias.text).toContain("[the-tide]");
    expect(alias.text).toContain("sea-change");
    const latin = await searchConcepts(store, { query: "lucerna" });
    expect(latin.text).toContain("[lantern]");
  });

  it("bounds the list and says how many matched", async () => {
    const ten = await searchConcepts(store, { query: "stone" });
    expect((ten.text.match(/\[stone-\d\d\]/g) ?? []).length).toBe(10);
    expect(ten.text).toContain("24");
    const twenty = await searchConcepts(store, { query: "stone", limit: 20 });
    expect((twenty.text.match(/\[stone-\d\d\]/g) ?? []).length).toBe(20);
  });

  it("filters by type", async () => {
    const r = await searchConcepts(store, { query: "stone", type: "Substance", limit: 3 });
    expect((r.text.match(/\[stone-\d\d\]/g) ?? []).length).toBe(3);
    const none = await searchConcepts(store, { query: "stone", type: "Figure" });
    expect(none.status).toBe("not_in_graph");
    expect(none.text).toContain("Figure");
  });

  it("answers a misspelt word with the nearest names, not with an empty list", async () => {
    const r = await searchConcepts(store, { query: "lantren" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/no concept/i);
    expect(r.text).toContain("[lantern]");
    expectFooter(r.text);
  });

  it("says so when nothing is even near", async () => {
    const r = await searchConcepts(store, { query: "zzzzqqqq" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/no concept/i);
    // "harvest" shares its first syllable with "Harbour" and is no near match.
    const syllable = await searchConcepts(store, { query: "harvest" });
    expect(syllable.status).toBe("not_in_graph");
    expect(syllable.text).toContain("No concept has a similar name.");
  });

  it("rejects malformed input with a message that says what to send", async () => {
    for (const args of [{ query: "" }, { query: "   " }, { query: "x".repeat(101) }]) {
      const r = await searchConcepts(store, args);
      expect(r.status).toBe("invalid_input");
      expect(r.text).toMatch(/query/);
    }
    expect((await searchConcepts(store, { query: "stone", limit: 25 })).status).toBe("invalid_input");
    expect((await searchConcepts(store, { query: "stone", limit: 0 })).status).toBe("invalid_input");
    expect((await searchConcepts(store, { query: "stone", type: "Planet" })).status).toBe("invalid_input");
  });
});

describe("get_concept", () => {
  it("returns the concept with its relations grouped by family, each with its first reference", async () => {
    const r = await getConcept(store, { concept: "lantern" });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("Lantern (lucerna) [lantern]");
    expect(r.text).toContain("Symbol");
    expect(r.text).toContain("5 relations");
    expect(r.text).toContain("https://symbolicworld.observer/concept-lantern");
    expect(r.text).toContain("https://w3id.org/symbolicworld/node/lantern");
    expect(r.text).toContain("symbolization");
    expect(r.text).toContain("no relation family");
    expect(r.text).toContain("Lantern (lucerna) [lantern] symbolizes The tide [the-tide]");
    expect(r.text).toContain("CW 14, par. 10");
    expect(r.text).toContain("Jung asserts");
    expect(r.text).toContain("3 references");
    expect(quoteCount(r.text)).toBe(5);
    expectFooter(r.text);
  });

  it("resolves a label or an alternative name and says which concept it took", async () => {
    const byLabel = await getConcept(store, { concept: "tide" });
    expect(byLabel.status).toBe("ok");
    expect(byLabel.text).toContain('"tide"');
    expect(byLabel.text).toContain("[the-tide]");
    const byAlias = await getConcept(store, { concept: "Sea-Change" });
    expect(byAlias.status).toBe("ok");
    expect(byAlias.text).toContain("[the-tide]");
    const byAddress = await getConcept(store, { concept: "https://symbolicworld.observer/concept-the-tide" });
    expect(byAddress.status).toBe("ok");
  });

  it("pages a concept with many relations, ten quotes at most per call", async () => {
    const first = await getConcept(store, { concept: "the-well" });
    expect(first.text).toContain("27 relations");
    expect(first.text).toMatch(/page 1 of 3/i);
    expect(quoteCount(first.text)).toBe(10);
    expect(first.text).toContain("A made-up note on the well.");
    const third = await getConcept(store, { concept: "the-well", page: 3 });
    expect(quoteCount(third.text)).toBe(7);
    const past = await getConcept(store, { concept: "the-well", page: 4 });
    expect(past.status).toBe("invalid_input");
    expect(past.text).toContain("3");
  });

  it("filters by relation family, with a group for relations without one", async () => {
    const composition = await getConcept(store, { concept: "the-well", family: "composition" });
    expect(composition.text).toMatch(/page 1 of 2/i);
    expect(composition.text).toContain("12");
    const none = await getConcept(store, { concept: "the-well", family: "none" });
    expect(none.status).toBe("ok");
    expect(quoteCount(none.text)).toBe(6);
    expect(none.text).toContain("Relations 1 to 6 of 6 without a relation family");
    const bogus = await getConcept(store, { concept: "the-well", family: "bogus" });
    expect(bogus.status).toBe("not_in_graph");
    expect(bogus.text).toContain("composition");
    expect(bogus.text).toContain("psychic-effect");
  });

  it("answers an unknown concept with the nearest matches", async () => {
    const r = await getConcept(store, { concept: "lantren" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/not in the graph/i);
    expect(r.text).toContain("[lantern]");
    expect(quoteCount(r.text)).toBe(0);
    expectFooter(r.text);
  });

  it("rejects malformed input", async () => {
    expect((await getConcept(store, { concept: "" })).status).toBe("invalid_input");
    expect((await getConcept(store, { concept: "lantern", page: 0 })).status).toBe("invalid_input");
    expect((await getConcept(store, { concept: "lantern", page: 1.5 })).status).toBe("invalid_input");
  });
});

describe("get_references", () => {
  it("returns every reference of a relation with volume, paragraph, quote and checks", async () => {
    const r = await getReferences(store, { subject: "lantern", relation: "symbolizes", object: "the-tide" });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("Lantern (lucerna) [lantern] symbolizes The tide [the-tide]");
    expect(r.text).toContain("symbolization");
    expect(r.text).toContain("CW 14, par. 10");
    expect(r.text).toContain("CW 12, par. 44");
    expect(r.text).toContain("CW 9i, par. 7");
    expect(r.text).toContain("Confidence: medium");
    expect(r.text).toContain("Cross-vendor check: other-vendor-model");
    expect(r.text).toContain("Note: A made-up note on this reference.");
    expect(quoteCount(r.text)).toBe(3);
    expect(r.text).toContain("https://symbolicworld.observer/concept-lantern");
    expect(r.text).toContain("https://w3id.org/symbolicworld/node/the-tide");
    expectFooter(r.text);
  });

  it("never shows a reported or quoted passage as Jung's own claim", async () => {
    const r = await getReferences(store, { subject: "lantern", relation: "symbolizes", object: "the-tide" });
    const blocks = r.text.split(/\n(?=\d+\. CW )/).filter((b) => /^\d+\. CW /.test(b));
    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toContain("Jung asserts");
    expect(blocks[0]).not.toContain("not Jung's own claim");
    expect(blocks[1]).toContain("Jung reports a parallel");
    expect(blocks[1]).toContain("not Jung's own claim");
    expect(blocks[1]).toContain("Source: the invented alchemists");
    expect(blocks[2]).toContain("Jung quotes a source");
    expect(blocks[2]).toContain("not Jung's own claim");
    expect(blocks[2]).toContain("Source: Invented Author, Made-up Treatise");
    for (const block of blocks) {
      // The claim type stands before the quote in every block.
      expect(block.indexOf("Jung ")).toBeLessThan(block.indexOf('Quote: "'));
    }
  });

  it("pages a relation with many references", async () => {
    const args = { subject: "keeper", relation: "tends", object: "lantern" };
    const first = await getReferences(store, args);
    expect(first.text).toContain("12 references");
    expect(first.text).toMatch(/page 1 of 2/i);
    expect(quoteCount(first.text)).toBe(10);
    const second = await getReferences(store, { ...args, page: 2 });
    expect(quoteCount(second.text)).toBe(2);
    expect(second.text).toContain("CW 8, par. 12");
    const past = await getReferences(store, { ...args, page: 3 });
    expect(past.status).toBe("invalid_input");
  });

  it("matches a relation name that is a phrase, in any case and with hyphens for spaces", async () => {
    const exact = await getReferences(store, { subject: "lantern", relation: "guides ships toward", object: "harbour" });
    expect(exact.status).toBe("ok");
    expect(exact.text).toContain("no relation family");
    expect(exact.text).toContain("pending-adjudication");
    const loose = await getReferences(store, { subject: "Lantern", relation: "Guides-Ships-Toward", object: "Harbour" });
    expect(loose.status).toBe("ok");
  });

  it("reports the confidence as the dataset stores it", async () => {
    const r = await getReferences(store, { subject: "compass", relation: "points-to", object: "harbour" });
    expect(r.text).toContain("Confidence: high -> medium");
  });

  it("answers an unknown relation with the relations that do exist between the two concepts", async () => {
    const r = await getReferences(store, { subject: "lantern", relation: "devours", object: "the-tide" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/not in the graph/i);
    expect(r.text).toContain("symbolizes");
    expect(r.text).toContain("opposes");
    expect(quoteCount(r.text)).toBe(0);
    expectFooter(r.text);
  });

  it("says when the relation exists only in the other direction", async () => {
    const r = await getReferences(store, { subject: "the-tide", relation: "symbolizes", object: "lantern" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toContain("Lantern (lucerna) [lantern] symbolizes The tide [the-tide]");
  });

  it("says when two concepts have no relation at all", async () => {
    const r = await getReferences(store, { subject: "compass", relation: "tends", object: "keeper" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/no relation between/i);
  });

  it("answers an unknown concept with the nearest matches", async () => {
    const r = await getReferences(store, { subject: "lantren", relation: "symbolizes", object: "the-tide" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toContain("[lantern]");
  });

  it("rejects malformed input", async () => {
    const empty = await getReferences(store, { subject: "lantern", relation: " ", object: "the-tide" });
    expect(empty.status).toBe("invalid_input");
    expect(empty.text).toContain("relation");
  });
});

describe("find_by_paragraph", () => {
  it("returns the relations that cite a paragraph, each with that reference", async () => {
    const r = await findByParagraph(store, { volume: "14", paragraph: 10 });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("CW 14, par. 10");
    expect(r.text).toContain("symbolizes");
    expect(r.text).toContain("opposes");
    expect(quoteCount(r.text)).toBe(2);
    expect(r.text).toContain("https://symbolicworld.observer/concept-lantern");
    expectFooter(r.text);
  });

  it("reads the volume in its common spellings", async () => {
    const r = await findByParagraph(store, { volume: "CW 9ii", paragraph: 300 });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("guides ships toward");
    const dotted = await findByParagraph(store, { volume: "9.1", paragraph: 7 });
    expect(dotted.status).toBe("ok");
  });

  it("tells a volume the data does not cover from a paragraph nothing cites", async () => {
    const uncovered = await findByParagraph(store, { volume: "7", paragraph: 5 });
    expect(uncovered.status).toBe("not_in_graph");
    expect(uncovered.text).toMatch(/does not cover CW 7/i);
    expect(uncovered.text).toContain("9ii");
    expect(uncovered.text).toContain("16");
    expectFooter(uncovered.text);

    const uncited = await findByParagraph(store, { volume: "14", paragraph: 11 });
    expect(uncited.status).toBe("not_in_graph");
    expect(uncited.text).toMatch(/nothing.*CW 14, par\. 11/i);
    expect(uncited.text).toContain("par. 10");
    expect(uncited.text).toContain("par. 120");
    expect(uncited.text).not.toMatch(/does not cover/i);

    const beyond = await findByParagraph(store, { volume: "14", paragraph: 9999 });
    expect(beyond.status).toBe("not_in_graph");
    expect(beyond.text).toContain("par. 120");
  });

  it("rejects what is no volume or no paragraph", async () => {
    const none = await findByParagraph(store, { volume: "42", paragraph: 1 });
    expect(none.status).toBe("invalid_input");
    expect(none.text).toContain("volume");
    const nine = await findByParagraph(store, { volume: "9", paragraph: 1 });
    expect(nine.status).toBe("invalid_input");
    expect(nine.text).toContain("9i");
    expect(nine.text).toContain("9ii");
    expect((await findByParagraph(store, { volume: "14", paragraph: 0 })).status).toBe("invalid_input");
    expect((await findByParagraph(store, { volume: "14", paragraph: 2.5 })).status).toBe("invalid_input");
    expect((await findByParagraph(store, { volume: "14", paragraph: 10, page: 2 })).status).toBe("invalid_input");
  });
});

describe("find_connections", () => {
  it("returns direct relations in both directions and links through a shared concept", async () => {
    const r = await findConnections(store, { concept_a: "lantern", concept_b: "the-tide" });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("Lantern (lucerna) [lantern] symbolizes The tide [the-tide]");
    expect(r.text).toContain("The tide [the-tide] opposes Lantern (lucerna) [lantern]");
    expect(quoteCount(r.text)).toBe(2);
    expect(r.text).toContain("Harbour [harbour]");
    expect(r.text).toContain("The well [the-well]");
    expect(r.text).toContain("guides ships toward");
    expect(r.text).toContain("cools");
    expect(r.text).toContain("https://symbolicworld.observer/concept-lantern");
    expect(r.text).toContain("https://w3id.org/symbolicworld/node/the-tide");
    expectFooter(r.text);
  });

  it("works when only two-step links exist", async () => {
    const r = await findConnections(store, { concept_a: "compass", concept_b: "the-tide" });
    expect(r.status).toBe("ok");
    expect(r.text).toMatch(/no direct relation/i);
    expect(r.text).toContain("Harbour [harbour]");
    expect(quoteCount(r.text)).toBe(0);
  });

  it("says plainly when two concepts are not connected within two steps", async () => {
    const r = await findConnections(store, { concept_a: "compass", concept_b: "keeper" });
    expect(r.status).toBe("not_in_graph");
    expect(r.text).toMatch(/^Not in the graph/);
    expect(r.text).toMatch(/no direct relation/i);
    expect(r.text).toMatch(/no shared concept/i);
    expectFooter(r.text);
  });

  it("bounds the quotes when a pair has many direct relations", async () => {
    const busy = fixtureStore((graph) => {
      for (let i = 1; i <= 14; i++) {
        graph.edges.push({
          subject: i % 2 ? "compass" : "keeper",
          relation: `made-up-relation-${i}`,
          object: i % 2 ? "keeper" : "compass",
          relation_family: { value: null, state: "pending-adjudication" },
          references: [
            {
              volume: "5",
              paragraph: 200 + i,
              quote: `made-up line ${i} about a compass and a keeper`,
              confidence: "high",
              verified: true,
              claim_type: "jung-asserts",
            },
          ],
        });
      }
    });
    const r = await findConnections(busy, { concept_a: "compass", concept_b: "keeper" });
    expect(r.status).toBe("ok");
    expect(r.text).toContain("14 direct relations");
    expect(quoteCount(r.text)).toBe(10);
    expect(r.text).toContain("made-up-relation-14");
  });

  it("answers an unknown concept with the nearest matches and rejects the same concept twice", async () => {
    const unknown = await findConnections(store, { concept_a: "lantren", concept_b: "the-tide" });
    expect(unknown.status).toBe("not_in_graph");
    expect(unknown.text).toContain("[lantern]");
    const same = await findConnections(store, { concept_a: "tide", concept_b: "the-tide" });
    expect(same.status).toBe("invalid_input");
  });
});

describe("about_atlas", () => {
  it("names the release, the counts, the licence, the DOIs and the citation line", async () => {
    const r = await aboutAtlas(store);
    expect(r.status).toBe("ok");
    expect(r.text).toContain("v9.9.9");
    expect(r.text).toContain("30 concepts");
    expect(r.text).toContain("33 relations");
    expect(r.text).toContain("47 references");
    expect(r.text).toContain("https://doi.org/10.0000/fixture.2");
    expect(r.text).toContain("https://doi.org/10.0000/fixture.1");
    expect(r.text).toContain("Tester, A. (2026). An invented graph");
    expect(r.text).toContain("CC BY 4.0");
    expect(r.text).toContain("rights holders");
    expect(r.text).toContain("CW 5, 8, 9i, 9ii, 12, 14, 16");
    expect(r.text).toContain("Jung reports a parallel");
    expect(quoteCount(r.text)).toBe(0);
  });
});
