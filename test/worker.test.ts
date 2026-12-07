import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleRequest, type Settings } from "../src/index";
import { fixtureStore, quoteCount } from "./helpers";

const store = fixtureStore();
const BASE = "http://localhost";

// A request built in a test has no Host header. A request over the network always has one.
async function send(incoming: Request, settings: Settings = {}): Promise<Response> {
  const headers = new Headers(incoming.headers);
  if (!headers.has("host")) headers.set("host", new URL(incoming.url).host);
  const request = new Request(incoming, { headers });
  const ctx = createExecutionContext();
  const response = await handleRequest(request, store, ctx, settings);
  await waitOnExecutionContext(ctx);
  return response;
}

function textOf(result: unknown): string {
  const content = (result as { content?: { type: string; text?: string }[] }).content ?? [];
  return content.map((c) => c.text ?? "").join("\n");
}

describe("the MCP endpoint", () => {
  let client: Client;

  beforeAll(async () => {
    client = new Client({ name: "test-client", version: "0.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      fetch: (input, init) => send(new Request(input as RequestInfo, init as RequestInit)),
    });
    await client.connect(transport);
  });

  afterAll(async () => {
    await client.close();
  });

  it("lists six read-only tools, each with a title and a short name", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "about_atlas",
      "find_by_paragraph",
      "find_connections",
      "get_concept",
      "get_references",
      "search_concepts",
    ]);
    for (const tool of tools) {
      expect(tool.name.length).toBeLessThanOrEqual(64);
      expect(tool.title, tool.name).toBeTruthy();
      expect(tool.annotations?.title, tool.name).toBeTruthy();
      expect(tool.annotations?.readOnlyHint, tool.name).toBe(true);
      expect(tool.annotations?.destructiveHint, tool.name).toBe(false);
      expect(tool.description!.length, tool.name).toBeGreaterThan(60);
      // A description says what the tool does and when it is useful. It gives no orders.
      expect(tool.description, tool.name).not.toMatch(/\b(you must|always|never|do not|don't|should|ignore|instead of)\b/i);
    }
  });

  it("answers a tool call with text that names the release", async () => {
    const result = await client.callTool({ name: "get_concept", arguments: { concept: "lantern" } });
    expect(result.isError).toBeFalsy();
    const text = textOf(result);
    expect(text).toContain("Lantern (lucerna) [lantern]");
    expect(text).toContain("release v9.9.9");
    expect(quoteCount(text)).toBeLessThanOrEqual(10);
  });

  it("runs every tool", async () => {
    const calls: [string, Record<string, unknown>][] = [
      ["search_concepts", { query: "stone", limit: 3 }],
      ["get_concept", { concept: "the-well", family: "composition", page: 2 }],
      ["get_references", { subject: "keeper", relation: "tends", object: "lantern", page: 2 }],
      ["find_by_paragraph", { volume: "14", paragraph: 10 }],
      ["find_connections", { concept_a: "lantern", concept_b: "the-tide" }],
      ["about_atlas", {}],
    ];
    for (const [name, args] of calls) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError, name).toBeFalsy();
      expect(textOf(result), name).toContain("release v9.9.9");
    }
  });

  it("answers an unknown concept in plain words, without an error flag and without a quote", async () => {
    const result = await client.callTool({ name: "get_concept", arguments: { concept: "nonesuch-thing" } });
    expect(result.isError).toBeFalsy();
    expect(textOf(result)).toMatch(/not in the graph/i);
    expect(quoteCount(textOf(result))).toBe(0);
  });

  it("flags input its own checks reject, with a message that names the parameter", async () => {
    const result = await client.callTool({ name: "find_by_paragraph", arguments: { volume: "42", paragraph: 3 } });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("volume");
  });

  it("gives a useful error when a required argument is missing or of the wrong kind", async () => {
    const attempts: [string, Record<string, unknown>, string][] = [
      ["find_by_paragraph", { volume: "14" }, "paragraph"],
      ["find_by_paragraph", { volume: "14", paragraph: "ten" }, "paragraph"],
      ["search_concepts", {}, "query"],
      ["search_concepts", { query: "stone", limit: 500 }, "limit"],
      ["get_references", { subject: "lantern", object: "the-tide" }, "relation"],
    ];
    for (const [name, args, parameter] of attempts) {
      const outcome = await client.callTool({ name, arguments: args }).then(
        (r) => ({ text: textOf(r), isError: r.isError === true }),
        (e: Error) => ({ text: e.message, isError: true }),
      );
      expect(outcome.isError, `${name} ${JSON.stringify(args)}`).toBe(true);
      expect(outcome.text, `${name} ${JSON.stringify(args)}`).toContain(parameter);
    }
  });
});

describe("the pages and other paths", () => {
  it("serves the documentation page at / and the privacy page at /privacy", async () => {
    const home = await send(new Request(`${BASE}/`));
    expect(home.status).toBe(200);
    expect(home.headers.get("content-type")).toContain("text/html");
    const homeText = await home.text();
    expect(homeText).toContain("An Atlas of C. G. Jung");
    expect(homeText).toContain("https://mcp.symbolicworld.observer/mcp");

    const privacy = await send(new Request(`${BASE}/privacy`));
    expect(privacy.status).toBe(200);
    expect(await privacy.text()).toContain("<h1>Privacy</h1>");
  });

  it("serves the terms at /terms and the support page at /support", async () => {
    const terms = await send(new Request(`${BASE}/terms`));
    expect(terms.status).toBe(200);
    expect(await terms.text()).toContain("<h1>Terms of use</h1>");
    const support = await send(new Request(`${BASE}/support`));
    expect(support.status).toBe(200);
    expect(await support.text()).toContain("<h1>Support</h1>");
  });

  it("serves the icon at /favicon.svg and lets the pages load it", async () => {
    const icon = await send(new Request(`${BASE}/favicon.svg`));
    expect(icon.status).toBe(200);
    expect(icon.headers.get("content-type")).toBe("image/svg+xml");
    expect(await icon.text()).toContain("#d9b44a");
    const home = await send(new Request(`${BASE}/`));
    expect(home.headers.get("content-security-policy")).toContain("img-src 'self'");
    const post = await send(new Request(`${BASE}/favicon.svg`, { method: "POST", body: "x" }));
    expect(post.status).toBe(405);
  });

  it("serves a directory's domain challenge as plain text when one is set, and 404 when none is", async () => {
    const path = "/.well-known/openai-apps-challenge";
    const unset = await send(new Request(`${BASE}${path}`));
    expect(unset.status).toBe(404);
    const blank = await send(new Request(`${BASE}${path}`), { openaiAppsChallenge: "  " });
    expect(blank.status).toBe(404);
    const set = await send(new Request(`${BASE}${path}`), { openaiAppsChallenge: "token-123" });
    expect(set.status).toBe(200);
    expect(set.headers.get("content-type")).toContain("text/plain");
    expect(await set.text()).toBe("token-123");
    const post = await send(new Request(`${BASE}${path}`, { method: "POST", body: "x" }), { openaiAppsChallenge: "token-123" });
    expect(post.status).toBe(405);
  });

  it("answers 404 for other paths and does not serve the data files", async () => {
    for (const path of ["/nope", "/data/manifest.json", "/data/concepts/lantern.json", "/pages.json"]) {
      const response = await send(new Request(`${BASE}${path}`));
      expect(response.status, path).toBe(404);
    }
  });

  it("refuses to change anything: only GET and HEAD on the pages", async () => {
    const response = await send(new Request(`${BASE}/`, { method: "POST", body: "x" }));
    expect(response.status).toBe(405);
  });

  it("refuses a Host header that is neither the connector's domain nor a local address", async () => {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    const foreign = await send(
      new Request(`${BASE}/mcp`, { method: "POST", body, headers: { ...headers, host: "evil.example" } }),
    );
    expect(foreign.status).toBe(403);
    const own = await send(
      new Request(`${BASE}/mcp`, { method: "POST", body, headers: { ...headers, host: "mcp.symbolicworld.observer" } }),
    );
    expect(own.status).not.toBe(403);
  });

  it("lets any well-formed web origin call the endpoint and refuses a malformed one", async () => {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    const open = await send(
      new Request(`${BASE}/mcp`, { method: "POST", body, headers: { ...headers, origin: "https://example.org" } }),
    );
    expect(open.status).not.toBe(403);
    expect(open.headers.get("access-control-allow-origin")).toBe("*");

    const opaque = await send(new Request(`${BASE}/mcp`, { method: "POST", body, headers: { ...headers, origin: "null" } }));
    expect(opaque.status).toBe(403);

    const preflight = await send(
      new Request(`${BASE}/mcp`, {
        method: "OPTIONS",
        headers: { origin: "https://example.org", "access-control-request-method": "POST" },
      }),
    );
    expect(preflight.status).toBeLessThan(300);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
  });
});
