# Build plan for the Symbolic World connector

Written on 7 December 2026 from the approved design in `docs/design.md`. The design says what the connector is for. This file is the builder's plan for making it.

## What was read first

- Cloudflare's `createMcpHandler` reference (page dated 27 October 2026). The handler comes from `agents/mcp/server`, takes a factory that builds a fresh MCP server per request, and needs the exact `@modelcontextprotocol/server` version its Agents release names. Installed: `agents` 0.35.0 with `@modelcontextprotocol/server` 2.4.0.
- Anthropic's review checklist and submission guide. They confirm the design's directory rules. The listing takes a name of up to 100 characters, a one-liner of up to 200, a description of up to 2,000, one to five categories and a permanent address slug.
- The MCP registry's remote-server page. A remote server needs one `server.json` with a `remotes` entry of type `streamable-http`.
- The v3.0.1 dataset file, profiled before any code. The findings that shaped the plan are under "Data facts".

## Repository layout

```
release.json            the release the build expects: version, DOIs, citation, checksum
wrangler.jsonc          Worker configuration
content/                the two pages as Markdown, with placeholders for release facts
src/
  index.ts              Worker entry: /, /privacy and /mcp
  server.ts             registers the six tools
  store.ts              reads the data files through the assets binding
  tools/                one file per tool, each a plain function over the store
  render.ts             turns a reference or relation into text
  text.ts               normalising and matching of names
  volumes.ts            parsing of volume input
  build/transform.ts    dataset file in, data files out (no network, tested)
scripts/
  build-data.ts         fetch, check, write
  update-release.ts     the release-update command
  exercise.ts           scripted MCP client for the local run
test/                   fixture with made-up quotes, and the tests
docs/                   design, plan, listing drafts, the record of the local run
build/                  build output, not in git
```

## Data build

`npm run build:data` does this, in order:

1. Fetches `https://symbolicworld.observer/graph.json` and computes its SHA-256.
2. Stops if `_version` differs from `release.json`.
3. Stops if the checksum differs from the one in `release.json`. That happens when the site's file changed without a new version, which is the removed-quote case. `--accept-changed` records the new checksum, so git shows the change and still holds no quote.
4. Writes the data files into `build/assets/data/`:
   - `manifest.json`: release, counts, checksum, DOIs, citation, volumes covered
   - `search.json`: identifier, label, type, alternative names and relation count per concept
   - `concepts/<id>.json`: the concept, its relations in both directions, and the first reference of each
   - `references/<subject>.json`: every reference of the relations that start at that concept
   - `paragraphs/<volume>.json` and `paragraphs/<volume>/<hundred>.json`: cited paragraphs, in files of one hundred paragraphs each
5. Stops if the concepts, relations or references it wrote differ from the dataset file's own `_counts`.
6. Renders `content/*.md` into `build/assets/pages/` with the release facts filled in.

Quotes pass through unchanged. The build does not count words to enforce the 25-word bound, because 25 quotes in v3.0.1 count 26 to 28 by a split on spaces. It stops only on a quote of more than 40 such words or 400 characters, which would mean a damaged file.

## Data facts that shaped the plan

- `shadow` is no identifier. The concept is `the-shadow`, and `concept-shadow` on the site is a missing page. Every tool that takes a concept therefore accepts an identifier, a label or an alternative name, resolves an exact match, and says which concept it resolved to.
- 188 concepts carry alternative names and 115 a Latin name. Search uses them.
- A reference can carry a `source` (962 do) and a `note` (556 do). Both travel with the quote. The source is what keeps a reported passage from reading as Jung's own.
- The pair `the-unconscious` and `consciousness` has 39 direct relations, and `the-unconscious` has 387 relations. Both need paging.
- At most 11 references cite one paragraph.
- Some relation names are long phrases with spaces. The tools match a relation as a whole string.

## The six tools

Every tool has a `title` and `readOnlyHint: true`. Every answer names the release and states that the quotations remain with their rights holders and the structure is under CC BY 4.0. Every concept comes with its page address and its permanent identifier. A call returns at most 10 references with quotes.

An unknown concept or relation gets a plain "not in the graph" answer with the nearest matches. Malformed input gets an error that says what to send instead.

| Tool | Input | Output | Negative and error cases |
|---|---|---|---|
| `search_concepts` | `query`, optional `type`, optional `limit` (1 to 20, default 10) | Matching concepts: identifier, label, type, relation count, page address | No match: says so and offers the closest names. Empty or overlong query: error |
| `get_concept` | `concept`, optional `family`, optional `page` | The concept, its relation counts per family, and a page of 10 relations grouped by family, each with its first reference | Unknown concept: nearest matches. Unknown family: the families this concept has. Page past the end: the last page number |
| `get_references` | `subject`, `relation`, `object`, optional `page` | Up to 10 references: volume, paragraph, claim type, source, quote, confidence, cross-vendor check, note | Unknown concept: nearest matches. Unknown relation: the relations that do exist between the two, in both directions |
| `find_by_paragraph` | `volume`, `paragraph`, optional `page` | The relations that cite the paragraph, each with that reference | Volume not covered: says so and lists the eleven covered. Nothing cited: says so and names the nearest cited paragraphs. No such volume: error |
| `find_connections` | `concept_a`, `concept_b` | Direct relations in both directions (10 with quotes, the rest by name), then up to 10 shared concepts with one relation per side | Unknown concept: nearest matches. The same concept twice: error |
| `about_atlas` | none | Release, counts, volumes, claim types, checks, licence, DOIs, citation line, links | none |

Every quote carries its claim type in words: "Jung asserts" is his own voice, "Jung reports a parallel" is another tradition's or author's doctrine that he reports, and "Jung quotes a source" rests on a source he quotes. Relations without a family form the group "no relation family". The `verified` flag is true everywhere and is left out. The tools report the confidence and the cross-vendor check in the dataset's own wording.

## The Worker

- `createMcpHandler` on `/mcp`, stateless, no sign-in.
- The data ships as static assets behind a binding, with the Worker in front of every request. The data files are not served directly.
- Any well-formed web origin may call. The handler's default would refuse browser clients on a custom domain. The data is public and there is no sign-in, so an origin list would protect nothing. This is a call for Damian to check.
- Workers Logs stay off, so Cloudflare stores no request details. The Worker writes no log lines.
- The custom domain `mcp.symbolicworld.observer` is in `wrangler.jsonc`. It takes effect only on a deploy, and a deploy needs Damian's word.
- No per-tool count in this version. It needs Analytics Engine and a new token permission for the stats script, which the design rules out.

## The two pages

`content/index.md` (documentation) and `content/privacy.md` are Markdown so that Vale checks them and Damian can read them as text. The build turns them into HTML. The Worker serves them at `/` and `/privacy`.

## Tests

Written before the code they test. Fixtures use invented concepts and invented quotes.

- Build: version mismatch stops, count mismatch stops, a 28-word quote passes unchanged, an oversized quote stops, the build records the checksum.
- Each tool against the fixture: the normal case, unknown identifiers, malformed input, paging, a hub concept with many relations, a volume the data does not cover.
- Attribution: a reported or quoted passage never renders without its claim type and source.
- The Worker: tool list with titles and annotations, a tool call over HTTP, both pages, an unknown path.

After the tests, the builder builds the real data and exercises every tool through `wrangler dev` with a scripted MCP client and the MCP Inspector. The output goes into `docs/local-run.md` with the quotes cut out.

## Release update

`npm run release:update -- v3.1.0` reads `CITATION.cff` at that tag of the public atlas repository, looks up the version DOI on Zenodo, and rewrites `release.json`. Then `npm run build:data -- --accept-changed`, `npm test`, and a deploy on Damian's word.

## Listing drafts

`docs/listing/` holds the name, the one-liner, the description, the use cases and the `server.json` for the registry.

## What needs Damian's word

Creating the GitHub repository, any push, any deploy, the DNS entry, his own trial in Claude, and every submission.

## Added on 7 December 2026, after the build

Damian asked that the build cover every step of the release and keep his own part small. These parts came on top of the plan above:

- Two more pages, `/terms` and `/support`. The ChatGPT directory requires both addresses.
- The icon of the atlas site, the circumpunct, as the listing icon and as the pages' icon at `/favicon.svg`.
- A route for OpenAI's domain check at `/.well-known/openai-apps-challenge`. It answers only when `OPENAI_APPS_CHALLENGE` holds the token from OpenAI's portal.
- `npm run check:live`, which checks a running connector from the outside and fails loudly.
- `npm run release -- <version> [--deploy]`, one command for a release of the atlas.
- A workflow that publishes `server.json` to the MCP registry when started by hand.
- The ChatGPT plugin package under `docs/listing/chatgpt/` and `npm run chatgpt:zip`.
- `docs/release-steps.md` and `docs/listing/submissions.md`, which say what each step does and which word of Damian's it needs.
