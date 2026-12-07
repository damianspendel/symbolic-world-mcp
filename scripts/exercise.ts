// Calls every tool of a running connector through the official MCP client and
// prints what came back, as Markdown.
//
//   npm run exercise                       against http://localhost:8787/mcp
//   npm run exercise -- --url <address>    against another address
//   npm run exercise -- --redact           leave quotations and notes out of the print
//
// The redacted print is what docs/local-run.md holds, because no quotation
// from the Collected Works belongs in git.

import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const args = process.argv.slice(2);
const urlIndex = args.indexOf("--url");
const url = urlIndex >= 0 ? args[urlIndex + 1]! : "http://localhost:8787/mcp";
const redact = args.includes("--redact");

type Call = [tool: string, input: Record<string, unknown>, what: string];

const CALLS: Call[] = [
  ["about_atlas", {}, "the source and its citation"],

  ["search_concepts", { query: "shadow" }, "a word that is no identifier by itself"],
  ["search_concepts", { query: "coincidentia oppositorum" }, "an alternative name"],
  ["search_concepts", { query: "mercurius", type: "Figure", limit: 3 }, "type filter and limit"],
  ["search_concepts", { query: "shaddow" }, "a misspelt word"],
  ["search_concepts", { query: "zzzzqqqq" }, "nothing near"],
  ["search_concepts", { query: "   " }, "malformed: blank query"],
  ["search_concepts", { query: "anima", limit: 500 }, "malformed: limit out of range"],
  ["search_concepts", { query: "anima", type: "Planet" }, "malformed: unknown type"],

  ["get_concept", { concept: "the-shadow" }, "a concept by identifier"],
  ["get_concept", { concept: "shadow" }, "a concept by label, resolved"],
  ["get_concept", { concept: "the-unconscious" }, "the concept with the most relations, page 1"],
  ["get_concept", { concept: "the-unconscious", page: 39 }, "its last page"],
  ["get_concept", { concept: "the-unconscious", page: 40 }, "a page past the end"],
  ["get_concept", { concept: "the-unconscious", family: "opposition" }, "one relation family"],
  ["get_concept", { concept: "the-unconscious", family: "none" }, "the relations without a family"],
  ["get_concept", { concept: "the-unconscious", family: "bogus" }, "an unknown family"],
  ["get_concept", { concept: "orgone" }, "an unknown concept"],
  ["get_concept", { concept: "" }, "malformed: empty concept"],

  ["get_references", { subject: "the-unconscious", relation: "compensates", object: "consciousness" }, "the relation with the most references, page 1"],
  ["get_references", { subject: "the-unconscious", relation: "compensates", object: "consciousness", page: 3 }, "its last page"],
  ["get_references", { subject: "the-unconscious", relation: "compensates", object: "consciousness", page: 4 }, "a page past the end"],
  ["get_references", { subject: "nigredo", relation: "precedes", object: "albedo" }, "a relation with reported and quoted passages"],
  ["get_references", { subject: "the-shadow", relation: "devours", object: "projection" }, "an unknown relation"],
  ["get_references", { subject: "consciousness", relation: "compensates", object: "the-unconscious" }, "a relation asked in the wrong direction"],
  ["get_references", { subject: "orgone", relation: "is", object: "anima" }, "an unknown concept"],
  ["get_references", { subject: "anima", object: "animus" }, "malformed: no relation"],

  ["find_by_paragraph", { volume: "9ii", paragraph: 74 }, "a cited paragraph"],
  ["find_by_paragraph", { volume: "CW 5", paragraph: 671 }, "the most cited paragraph, page 1"],
  ["find_by_paragraph", { volume: "5", paragraph: 671, page: 2 }, "its second page"],
  ["find_by_paragraph", { volume: "14", paragraph: 10000 }, "a paragraph nothing cites"],
  ["find_by_paragraph", { volume: "18", paragraph: 5 }, "a volume the data does not cover"],
  ["find_by_paragraph", { volume: "9", paragraph: 1 }, "malformed: volume 9 without its part"],
  ["find_by_paragraph", { volume: "42", paragraph: 1 }, "malformed: no such volume"],
  ["find_by_paragraph", { volume: "14", paragraph: -3 }, "malformed: negative paragraph"],
  ["find_by_paragraph", { volume: "14", paragraph: "ten" }, "malformed: paragraph as a word"],

  ["find_connections", { concept_a: "shadow", concept_b: "projection" }, "the design's example question"],
  ["find_connections", { concept_a: "the-unconscious", concept_b: "consciousness" }, "the pair with the most direct relations"],
  ["find_connections", { concept_a: "anima", concept_b: "great-mother" }, "two concepts with a few relations"],
  ["find_connections", { concept_a: "the-censor", concept_b: "shulamite" }, "two concepts far apart"],
  ["find_connections", { concept_a: "anima", concept_b: "Anima" }, "malformed: the same concept twice"],
  ["find_connections", { concept_a: "orgone", concept_b: "anima" }, "an unknown concept"],
];

function redacted(text: string): string {
  return text
    .replace(/Quote: "(.*)"$/gm, (_, q: string) => `Quote: "[${q.trim().split(/\s+/).length} words, left out of this record]"`)
    .replace(/^(\s*)Note: .*$/gm, "$1Note: [left out of this record]")
    .replace(/^Vocabulary note: .*$/gm, "Vocabulary note: [left out of this record]");
}

function textOf(result: unknown): string {
  const content = (result as { content?: { text?: string }[] }).content ?? [];
  return content.map((c) => c.text ?? "").join("\n");
}

const client = new Client({ name: "exercise-script", version: "0.1.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(url)));

const server = client.getServerVersion();
console.log(`Server: ${server?.name} ${server?.version}${server?.title ? ` (${server.title})` : ""}`);
console.log(`Address: ${url}`);
console.log("");

const { tools } = await client.listTools();
console.log(`## tools/list: ${tools.length} tools\n`);
console.log("| Name | Title | readOnlyHint | destructiveHint | Name length | Required input |");
console.log("|---|---|---|---|---|---|");
for (const t of tools) {
  const required = ((t.inputSchema as { required?: string[] }).required ?? []).join(", ") || "none";
  console.log(
    `| \`${t.name}\` | ${t.title} | ${t.annotations?.readOnlyHint} | ${t.annotations?.destructiveHint} | ${t.name.length} | ${required} |`,
  );
}
console.log("");
for (const t of tools) console.log(`- \`${t.name}\`: ${t.description}`);
console.log("");

let maxQuotes = 0;
let maxChars = 0;
let maxMs = 0;
let n = 0;
for (const [tool, input, what] of CALLS) {
  n += 1;
  const started = performance.now();
  const outcome = await client.callTool({ name: tool, arguments: input }).then(
    (r) => ({ text: textOf(r), flag: r.isError === true ? "isError: true" : "isError: false" }),
    (e: Error) => ({ text: e.message, flag: "protocol error" }),
  );
  const ms = Math.round(performance.now() - started);
  const quotes = (outcome.text.match(/Quote: "/g) ?? []).length;
  maxQuotes = Math.max(maxQuotes, quotes);
  maxChars = Math.max(maxChars, outcome.text.length);
  maxMs = Math.max(maxMs, ms);
  console.log(`## ${n}. ${tool}: ${what}\n`);
  console.log(`Input: \`${JSON.stringify(input)}\``);
  console.log(`Result: ${outcome.flag}, ${outcome.text.length} characters, ${quotes} quotes, ${ms} ms\n`);
  console.log("```text");
  console.log(redact ? redacted(outcome.text) : outcome.text);
  console.log("```\n");
}

console.log(`## Totals\n`);
console.log(`${n} calls. Most quotes in one answer: ${maxQuotes}. Longest answer: ${maxChars} characters. Slowest call: ${maxMs} ms.`);
await client.close();
