// Checks a running connector from the outside and exits with 1 if anything is
// off. It prints no quotation.
//
//   npm run check:live                       against https://mcp.symbolicworld.observer
//   npm run check:live -- --url <origin>     against another origin, such as http://localhost:8787
//   npm run check:live -- --resolver 1.1.1.1 ask that DNS server for the address
//
// The checks do not depend on one release of the atlas, apart from the release
// number, which has to match release.json.

import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const args = process.argv.slice(2);
const urlIndex = args.indexOf("--url");
const origin = (urlIndex >= 0 ? args[urlIndex + 1]! : "https://mcp.symbolicworld.observer").replace(/\/+$/, "");

// A name that did not exist a minute ago can stay "not found" in a local DNS
// cache for half an hour. --resolver asks a named DNS server instead.
const resolverIndex = args.indexOf("--resolver");
if (resolverIndex >= 0) {
  const { Agent, setGlobalDispatcher } = await import("undici");
  const { Resolver } = await import("node:dns");
  const resolver = new Resolver();
  resolver.setServers([args[resolverIndex + 1]!]);
  setGlobalDispatcher(
    new Agent({
      connect: {
        lookup: (hostname, options, callback) => {
          resolver.resolve4(hostname, (error, addresses) => {
            if (error) return callback(error, "", 4);
            if (typeof options === "object" && options.all) {
              return callback(null, addresses.map((address) => ({ address, family: 4 })) as never, 4);
            }
            callback(null, addresses[0]!, 4);
          });
        },
      },
    }),
  );
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const release = JSON.parse(await readFile(join(root, "release.json"), "utf8")) as { version: string };

const TOOLS = ["search_concepts", "get_concept", "get_references", "find_by_paragraph", "find_connections", "about_atlas"];
const MAX_QUOTES = 10;

let failed = 0;
function check(what: string, ok: boolean, detail = ""): void {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? `  (${detail})` : ""}`);
}

interface Answer {
  code: number;
  type: string;
  body: string;
  /** The status, plus what a firewall in front of the Worker says about itself when it answers in the Worker's place. */
  note: string;
}

async function status(path: string, init?: RequestInit): Promise<Answer> {
  const response = await fetch(`${origin}${path}`, { redirect: "manual", ...init });
  const body = await response.text();
  const type = response.headers.get("content-type") ?? "";
  const mitigated = response.headers.get("cf-mitigated");
  const title = type.includes("text/html") ? /<title>([^<]{0,80})/i.exec(body)?.[1] : undefined;
  const foreign = response.status !== 200 && response.status !== 404 && title ? `, page title "${title}"` : "";
  const note = `${response.status}${mitigated ? `, cf-mitigated: ${mitigated}` : ""}${foreign}`;
  return { code: response.status, type, body, note };
}

async function main(): Promise<void> {
console.log(`Checking ${origin} against release ${release.version}\n`);

// The pages and the paths that must stay closed.
for (const [path, heading] of [
  ["/", "An Atlas of C. G. Jung"],
  ["/privacy", "<h1>Privacy</h1>"],
  ["/terms", "<h1>Terms of use</h1>"],
  ["/support", "<h1>Support</h1>"],
] as const) {
  const page = await status(path);
  check(`page ${path}`, page.code === 200 && page.type.includes("text/html") && page.body.includes(heading), page.note);
}
const icon = await status("/favicon.svg");
check("the icon at /favicon.svg", icon.code === 200 && icon.type === "image/svg+xml" && icon.body.startsWith("<svg"), icon.note);
const home = await status("/");
check("the documentation page names this release", home.body.includes(release.version));
for (const path of ["/data/manifest.json", "/data/search.json", "/pages.json", "/nope"]) {
  const closed = await status(path);
  check(`no file at ${path}`, closed.code === 404, closed.note);
}
const opaque = await status("/mcp", {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream", origin: "null" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
check("a request with Origin: null is refused", opaque.code === 403 && opaque.body.includes("Origin"), opaque.note);

// The MCP endpoint, through the official client.
const client = new Client({ name: "symbolic-world-check", version: "0.1.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(`${origin}/mcp`)));
const server = client.getServerVersion();
check("the server names itself", server?.title === "An Atlas of C. G. Jung", `${server?.name} ${server?.version}`);

const { tools } = await client.listTools();
const names = tools.map((t) => t.name).sort();
check("six tools, the ones the design names", JSON.stringify(names) === JSON.stringify([...TOOLS].sort()), names.join(", "));
check(
  "every tool has a title and declares that it only reads",
  tools.every((t) => t.title && t.annotations?.readOnlyHint === true && t.annotations?.destructiveHint === false),
);

interface Outcome {
  text: string;
  isError: boolean;
  quotes: number;
}

async function call(name: string, input: Record<string, unknown>): Promise<Outcome> {
  const result = (await client.callTool({ name, arguments: input })) as {
    content?: { type: string; text?: string }[];
    isError?: boolean;
  };
  const text = (result.content ?? []).map((c) => c.text ?? "").join("\n");
  return { text, isError: result.isError === true, quotes: (text.match(/Quote: "/g) ?? []).length };
}

const footer = `release ${release.version}`;

const about = await call("about_atlas", {});
check("about_atlas names this release", !about.isError && about.text.includes(`Release: ${release.version}`));
check("about_atlas gives the citation and the licence", about.text.includes("Citation:") && about.text.includes("CC BY 4.0"));

const search = await call("search_concepts", { query: "anima" });
check("search_concepts finds anima", !search.isError && search.text.includes("[anima]") && search.quotes === 0);

const concept = await call("get_concept", { concept: "anima" });
check(
  "get_concept returns relations with references, ten quotations at most",
  !concept.isError && concept.quotes > 0 && concept.quotes <= MAX_QUOTES && /CW \w+, par\. \d+/.test(concept.text),
  `${concept.quotes} quotations`,
);
check("every quotation follows a claim type", (concept.text.match(/Jung (asserts|reports|quotes)/g) ?? []).length >= concept.quotes);
check("the answer names its release", concept.text.includes(footer));

const pair = await call("find_connections", { concept_a: "anima", concept_b: "animus" });
check("find_connections answers for anima and animus", !pair.isError && pair.quotes <= MAX_QUOTES && pair.text.includes("[animus]"));

const paragraph = await call("find_by_paragraph", { volume: "9ii", paragraph: 1 });
check("find_by_paragraph answers for a covered volume", !paragraph.isError && paragraph.quotes <= MAX_QUOTES);

const missingRelation = await call("get_references", { subject: "anima", relation: "zzz-no-such-relation", object: "animus" });
check(
  "get_references says plainly when a relation is not in the graph",
  !missingRelation.isError && missingRelation.text.startsWith("Not in the graph") && missingRelation.quotes === 0,
);

const unknown = await call("get_concept", { concept: "zzzzqqqq" });
check("an unknown concept gets \"Not in the graph\", without an error flag", !unknown.isError && unknown.text.startsWith("Not in the graph"));

const malformed = await call("find_by_paragraph", { volume: "42", paragraph: 1 });
check("a volume that does not exist is flagged as an input error", malformed.isError);

await client.close();

}

try {
  await main();
} catch (error) {
  const cause = error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : "";
  check("the check ran to its end", false, `${error instanceof Error ? error.message : String(error)}${cause}`);
}

console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} ${failed === 1 ? "check" : "checks"} failed.`);
process.exit(failed === 0 ? 0 : 1);
