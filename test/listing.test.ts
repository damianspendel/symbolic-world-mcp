import { describe, expect, it } from "vitest";
import description from "../docs/listing/description.txt?raw";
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
});
