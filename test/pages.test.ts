import { describe, expect, it } from "vitest";
import indexMd from "../content/index.md?raw";
import privacyMd from "../content/privacy.md?raw";
import { renderPages } from "../src/build/pages";
import { transform } from "../src/build/transform";
import type { Manifest } from "../src/types";
import { FIXTURE_RELEASE, FIXTURE_SHA, makeFixtureGraph } from "./fixture";

const manifest = transform(makeFixtureGraph(), FIXTURE_RELEASE, FIXTURE_SHA).get("manifest.json") as Manifest;

describe("renderPages", () => {
  const pages = renderPages({ index: indexMd, privacy: privacyMd }, manifest);

  it("fills every placeholder with the facts of the release", () => {
    for (const html of [pages.index, pages.privacy]) {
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

  it("stops on a placeholder it has no value for", () => {
    expect(() => renderPages({ index: "# T\n\n{{nonsense}}", privacy: privacyMd }, manifest)).toThrow(/nonsense/);
  });

  it("escapes release facts so they cannot inject markup", () => {
    const odd = { ...manifest, citation: 'A <script>alert(1)</script> "B"' };
    const html = renderPages({ index: indexMd, privacy: privacyMd }, odd).index;
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});
