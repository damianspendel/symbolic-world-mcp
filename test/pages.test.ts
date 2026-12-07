import { describe, expect, it } from "vitest";
import faviconSvg from "../content/favicon.svg?raw";
import indexMd from "../content/index.md?raw";
import privacyMd from "../content/privacy.md?raw";
import supportMd from "../content/support.md?raw";
import termsMd from "../content/terms.md?raw";
import { renderPages } from "../src/build/pages";
import { transform } from "../src/build/transform";
import type { Manifest } from "../src/types";
import { FIXTURE_RELEASE, FIXTURE_SHA, makeFixtureGraph } from "./fixture";

const manifest = transform(makeFixtureGraph(), FIXTURE_RELEASE, FIXTURE_SHA).get("manifest.json") as Manifest;

describe("renderPages", () => {
  const sources = { index: indexMd, privacy: privacyMd, terms: termsMd, support: supportMd, favicon: faviconSvg };
  const pages = renderPages(sources, manifest);

  it("fills every placeholder with the facts of the release", () => {
    for (const html of [pages.index, pages.privacy, pages.terms, pages.support]) {
      expect(html).not.toContain("{{");
      expect(html).toMatch(/^<!doctype html>/i);
    }
    expect(pages.index).toContain("v9.9.9");
    expect(pages.index).toContain("30 concepts");
    expect(pages.index).toContain("CW 5, 8, 9i, 9ii, 12, 14, 16");
    expect(pages.index).toContain("https://mcp.symbolicworld.observer/mcp");
    expect(pages.index).toContain("An invented graph");
    expect(pages.index).toContain("https://doi.org/10.0000/fixture.2");
  });

  it("states the licence, the standing of the quotations and the contact on the documentation page", () => {
    expect(pages.index).toContain("CC BY 4.0");
    expect(pages.index).toContain("rights holders");
    expect(pages.index).toContain("mailto:");
    expect(pages.index).toContain('href="/privacy"');
  });

  it("says on the privacy page what the connector keeps", () => {
    expect(pages.privacy).toContain("<h1>Privacy</h1>");
    expect(pages.privacy).toContain("stores no query text and no IP addresses");
    expect(pages.privacy).toContain("Cloudflare");
    expect(pages.privacy).toContain("mailto:");
  });

  it("states on the terms page the licence, the missing warranty and the contact", () => {
    expect(pages.terms).toContain("<h1>Terms of use</h1>");
    expect(pages.terms).toContain("CC BY 4.0");
    expect(pages.terms).toContain("rights holders");
    expect(pages.terms).toContain("without warranty");
    expect(pages.terms).toContain("https://symbolicworld.observer/graph.json");
    expect(pages.terms).toContain("mailto:");
  });

  it("gives on the support page the contact and the address of the connector", () => {
    expect(pages.support).toContain("<h1>Support</h1>");
    expect(pages.support).toContain("mailto:");
    expect(pages.support).toContain("https://mcp.symbolicworld.observer/mcp");
    expect(pages.support).toContain("/issues");
  });

  it("links every page to the others in its footer", () => {
    for (const html of [pages.index, pages.privacy, pages.terms, pages.support]) {
      for (const path of ["/", "/privacy", "/terms", "/support"]) expect(html).toContain(`href="${path}"`);
    }
  });

  it("gives every page the site's circumpunct as its icon and passes the icon through unchanged", () => {
    for (const html of [pages.index, pages.privacy, pages.terms, pages.support]) {
      expect(html).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
    }
    expect(pages.favicon).toBe(faviconSvg);
    expect(pages.favicon).toContain("#d9b44a");
    expect(pages.favicon).toContain("#191511");
  });

  it("stops on a placeholder it has no value for", () => {
    expect(() => renderPages({ ...sources, index: "# T\n\n{{nonsense}}" }, manifest)).toThrow(/nonsense/);
  });

  it("escapes release facts so they cannot inject markup", () => {
    const odd = { ...manifest, citation: 'A <script>alert(1)</script> "B"' };
    const html = renderPages(sources, odd).index;
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});
