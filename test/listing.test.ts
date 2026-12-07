import { describe, expect, it } from "vitest";
import favicon from "../content/favicon.svg?raw";
import chatgptIcon from "../docs/listing/chatgpt/assets/icon.svg?raw";
import mcpConfig from "../docs/listing/chatgpt/mcp.json";
import plugin from "../docs/listing/chatgpt/plugin.json";
import description from "../docs/listing/description.txt?raw";
import listingIcon from "../docs/listing/icon.svg?raw";
import name from "../docs/listing/name.txt?raw";
import oneLiner from "../docs/listing/one-liner.txt?raw";
import entry from "../docs/listing/server.json";
import pkg from "../package.json";
import { SERVER_VERSION } from "../src/server";
import { CONNECTOR_NAME, CONNECTOR_URL, SOURCE_REPOSITORY } from "../src/site";

describe("listing drafts", () => {
  it("keeps the Claude directory's limits", () => {
    expect(name.trim()).toBe(CONNECTOR_NAME);
    expect(name.trim().length).toBeLessThanOrEqual(100);
    expect(oneLiner.trim().length).toBeLessThanOrEqual(200);
    expect(description.trim().length).toBeLessThanOrEqual(2000);
  });

  it("uses no dash as punctuation", () => {
    expect(`${oneLiner}${description}`).not.toMatch(/[–—]/);
  });

  it("gives the registry the connector's own name, address, repository and version", () => {
    expect(entry.title).toBe(CONNECTOR_NAME);
    expect(entry.description.length).toBeLessThanOrEqual(100);
    expect(entry.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(entry.remotes).toEqual([{ type: "streamable-http", url: CONNECTOR_URL }]);
    expect(entry.repository.url).toBe(SOURCE_REPOSITORY);
    expect(entry.version).toBe(pkg.version);
    expect(SERVER_VERSION).toBe(pkg.version);
  });

  it("keeps the ChatGPT directory's limits and points at the connector's own pages", () => {
    const face = plugin.extensions["com.openai"].interface;
    expect(plugin.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(plugin.name.length).toBeLessThanOrEqual(64);
    expect(plugin.version).toBe(pkg.version);
    expect(face.displayName).toBe(CONNECTOR_NAME);
    expect(face.displayName.length).toBeLessThanOrEqual(30);
    expect(face.shortDescription.length).toBeLessThanOrEqual(30);
    expect(face.longDescription.length).toBeLessThanOrEqual(4000);
    expect(face.defaultPrompt.length).toBeLessThanOrEqual(3);
    for (const prompt of face.defaultPrompt) expect(prompt.length).toBeLessThanOrEqual(128);
    const origin = new URL(CONNECTOR_URL).origin;
    expect(face.websiteURL).toBe(`${origin}/`);
    expect(face.supportURL).toBe(`${origin}/support`);
    expect(face.privacyPolicyURL).toBe(`${origin}/privacy`);
    expect(face.termsOfServiceURL).toBe(`${origin}/terms`);
    expect(mcpConfig.mcpServers.atlas).toEqual({ type: "streamable-http", url: CONNECTOR_URL });
  });

  it("tells ChatGPT the same as the Claude listing, with the assistant's name changed", () => {
    const face = plugin.extensions["com.openai"].interface;
    expect(face.longDescription).not.toContain("Claude");
    const level = (text: string) => text.replace(/ChatGPT/g, "Claude").replace(/the (plugin|connector)/gi, "the connector");
    expect(level(face.longDescription)).toBe(level(description.trim()));
  });

  it("gives the reviewers five positive and three negative cases that name real tools", () => {
    const cases = plugin.extensions["com.openai"].review.test_cases;
    expect(cases.positive).toHaveLength(5);
    expect(cases.negative).toHaveLength(3);
    const tools = ["search_concepts", "get_concept", "get_references", "find_by_paragraph", "find_connections", "about_atlas"];
    for (const one of cases.positive) {
      for (const tool of one.tools_triggered.split(", ")) expect(tools).toContain(tool);
      expect(one.expected_behavior.length).toBeGreaterThan(20);
    }
  });

  it("uses one icon everywhere: the circumpunct the pages serve", () => {
    expect(listingIcon).toBe(favicon);
    expect(chatgptIcon).toBe(favicon);
  });
});
