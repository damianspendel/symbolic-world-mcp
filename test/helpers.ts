import faviconSvg from "../content/favicon.svg?raw";
import indexMd from "../content/index.md?raw";
import privacyMd from "../content/privacy.md?raw";
import supportMd from "../content/support.md?raw";
import termsMd from "../content/terms.md?raw";
import { renderPages } from "../src/build/pages";
import { transform } from "../src/build/transform";
import { MemoryStore } from "../src/store";
import type { Manifest, RawGraph } from "../src/types";
import { FIXTURE_RELEASE, FIXTURE_SHA, makeFixtureGraph } from "./fixture";

export function fixtureStore(change?: (graph: RawGraph) => void): MemoryStore {
  const graph = makeFixtureGraph();
  if (change) {
    change(graph);
    graph._counts = {
      nodes: graph.nodes.length,
      edges: graph.edges.length,
      references: graph.edges.reduce((n, e) => n + e.references.length, 0),
    };
  }
  const files = transform(graph, FIXTURE_RELEASE, FIXTURE_SHA);
  files.set("pages.json", renderPages(
      { index: indexMd, privacy: privacyMd, terms: termsMd, support: supportMd, favicon: faviconSvg },
      files.get("manifest.json") as Manifest,
    ));
  return new MemoryStore(files);
}

/** Number of quotes a tool answer carries. */
export function quoteCount(text: string): number {
  return (text.match(/Quote: "/g) ?? []).length;
}
