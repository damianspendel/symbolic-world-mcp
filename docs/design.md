# The Symbolic World connector: design

Status: approved by Damian on 7 December 2026 ("yes, approve the design, all ok but the listing name is "An Atlas of C.G.Jung""). No code exists yet. A reviewer read it as a builder would, and the answers to its questions are worked in.

## Intent

Assistants such as Claude and ChatGPT answer questions about Jung from memory and often invent paragraph numbers. The connector lets an assistant look the answer up in the atlas and reply with the relation, the volume and paragraph, the quoted passage and a link to the concept page.

Damian's reason, in his words: "i really want to make this work." Cold outreach by mail brought little use. The connector puts the references where readers already ask their questions, and every answer carries a link back to the site.

## Goals

- A reader adds the connector to their assistant once, asks a question about Jung, and gets relations that exist in the graph, each with volume, paragraph, quote and link.
- The connector is listed in the Claude connectors directory, the ChatGPT directory and the official MCP registry.
- Damian can see how much it gets used.
- It runs without upkeep between releases of the atlas, with one exception: when a quote is removed or corrected on the site, the connector follows in the same step.

## Non-goals

- No writing of any kind. Every tool is read-only.
- No sign-in. The data is public.
- No free-form query tool, such as a tool that takes a SPARQL query. The public query service already covers that, and a tool with unbounded output fails directory review.
- No panel or other interface inside the chat in this version.
- No text from the Collected Works beyond the stored quotes.
- No new content. The seminars are out of scope.

## Anti-goals

These would make the connector a failure even if it worked.

- An answer that looks sourced and has no relation in the graph behind it. When a concept or a relation is absent, the tool says so in plain words and offers the nearest matches. It never returns an empty success.
- A reference without its volume and paragraph.
- A reply that strings together a large number of quotes. One call returns a bounded page of references.
- A passage Jung reports from someone else presented as Jung's own claim. About 1,550 of the 6,882 references are typed as reported parallels or quoted sources, so the claim type travels with every quote.
- Storing what people ask.

## Constraints

- **The atlas repository stays untouched.** The connector lives in its own repository. The build chat remains the only builder in JungKG.
- **Quotes.** Damian decided on 7 December that answers carry the quotes. Each quote is the one the site shows for that reference, 25 words at most, and never appears without its reference. The response states that the quotations remain with their rights holders and that the structure is under CC BY 4.0, as the dataset file does. The quotes are never committed to the connector's repository: the build fetches them, and the tests use made-up quotes.
- **Removals.** The site invites removal requests for quotations. When a quote is removed or corrected on the site, the connector is rebuilt and deployed in the same step, so it never serves a quote the site has dropped.
- **Directory rules** (read on 7 December 2026 in Anthropic's submission guide and review checklist):
  - every tool has a `title` and `readOnlyHint: true`
  - tool names have 64 characters or fewer
  - a description says what the tool does and when to use it, and gives the assistant no orders about how to behave
  - every tool returns a useful error for bad input
  - responses stay reasonably sized
  - the server's domain matches the service
  - the listing needs a documentation address, a privacy policy address, a support contact and an icon
- **Publishing rules.** Nothing is pushed, deployed or submitted without Damian's explicit word. Accounts, terms and submissions are his.
- **Privacy.** The server keeps no query text and no caller addresses, the same rule the SPARQL service follows.

## Approaches

Three ways to build it were considered.

1. **A Cloudflare Worker that carries its own copy of the data.** A build script downloads the dataset file of one release, splits it into one small file per concept plus a search index, and ships those with the Worker. Each tool call reads one to three small files. Chosen.
2. **A Worker that reads the live dataset file on demand.** It would follow each release by itself. The file is 5 MB, and parsing it on a cold start can exceed the processing limit of Cloudflare's free plan. Answers would also change under a reader without a version to cite. Rejected for those two reasons.
3. **A Worker that forwards questions to the SPARQL service.** It adds a second service that must be up, it is slower, and it invites a free-form query tool. Rejected.

A package that readers install on their own computer was dropped early. The Claude directory no longer lists local servers by themselves, and it would reach only technical readers.

The chosen approach has one cost, and it corrects something said earlier in the conversation: the connector does not update itself. Each atlas release needs one command and one deploy of the connector. In return, every answer names the release it comes from, which matches the release's DOI.

This choice is Claude's call. Damian speaks about outcomes and left the how open.

## The design

### Where it runs

- A Cloudflare Worker in Damian's account, at `https://mcp.symbolicworld.observer/mcp`.
- Built with Cloudflare's stateless MCP handler (`createMcpHandler` from the Agents SDK, documented by Cloudflare on 27 October 2026). It needs no database and keeps no session.
- No sign-in. Open CORS, as the handler's default.

### The data

- Source: `https://symbolicworld.observer/graph.json`, fetched by the build script. The public repository does not carry this file at its release tags, so the site is the only source. It holds 1,243 concepts, 5,134 relations and 6,882 references.
- A small release file in the connector's repository names the release the build expects, with the facts the dataset file lacks: the version DOI, the all-versions DOI and the citation line. For v3.0.1 these are 10.5281/zenodo.24730830, 10.5281/zenodo.21631523 and the title, author and date from the atlas's `CITATION.cff` at the tag. The update command for a new release rewrites this file from that source.
- The build stops if the dataset file's version differs from the release file, or if the counts in the output differ from the counts the dataset file states. It records a checksum of the file it used.
- The build script writes one file per concept with its relations and references, a small search index of identifiers and labels, and an index from volume and paragraph to relations. These are build output and stay out of git.
- A concept's permanent identifier is `https://w3id.org/symbolicworld/node/<id>`, and its page is `https://symbolicworld.observer/concept-<id>`.
- What the data looks like, from the reviewer's profile of v3.0.1:
  - relations have no identifier of their own, and the triple of subject, relation and object is unique, so the triple is the key
  - 1,139 relations have no relation family and form their own group
  - every reference is marked verified, so the useful fields to report are the confidence and the cross-vendor check
  - the references cover eleven volumes, so a lookup by paragraph has to tell "volume not covered" from "nothing cited here"
  - 25 quotes count 26 to 28 words when split on spaces, so the build must not enforce the 25-word bound with a naive count

### The tools

All are read-only. Names and wording are for the builder to refine.

| Tool | What it answers | Returns |
|---|---|---|
| `search_concepts` | Which concepts match a word or name? | Up to 20 concepts: identifier, label, type, number of relations, page link |
| `get_concept` | What does Jung relate to this concept? | The concept and a page of its relations, grouped by relation family, each with its first reference |
| `get_references` | Where does Jung state this relation? | Up to 10 references per call for one relation: volume, paragraph, quote, claim type, confidence, the cross-vendor check, link |
| `find_by_paragraph` | What does the graph hold for this volume and paragraph? | The relations that cite that paragraph, or a plain statement that the volume is not covered |
| `find_connections` | How are these two concepts related? | Direct relations in both directions, and a bounded list of two-step links through a shared concept |
| `about_atlas` | What is this source and how is it cited? | Release, counts, licence, DOI and the citation line |

Every item carries the concept's page address on the site and its permanent identifier at w3id.org. Every response names the release of the data.

### What a reader sees

A question and the kind of answer the tools make possible:

```
Reader:    Where does Jung link the shadow to projection?

Assistant: The atlas (release v3.0.1) holds these relations:
           - <relation>, CW <volume>, par. <number>, <claim type>: "<the quoted passage, 25 words at most>"
           - ...
           Concept page: https://symbolicworld.observer/concept-shadow
```

### Counting use

- The figure is requests per day to `mcp.symbolicworld.observer`, read from Cloudflare's zone analytics.
- The daily stats script (`sw_stats.py` in `~/Claude/Projects/symbolicworld-stats`) already reads that zone with a read-only token. It gets one added query for the connector's host and one line in the daily message. No new token permission and no stats address on the Worker.
- A count per tool is not in this version. The tool name travels in the request body, which zone analytics does not see.
- No query text and no addresses are kept.

### Tests

- Each tool is tested against a small fixed sample of the data, including unknown identifiers and malformed input.
- Every tool is run through the MCP Inspector and as a custom connector in Damian's own Claude before any submission. The directory's portal asks for this.

### Distribution, in this order

1. **By address.** Anyone can add the address as a custom connector. A short page on the site explains how.
2. **The official MCP registry.** One `server.json` with the address, published with the registry's command-line tool.
3. **The Claude connectors directory.** Submitted through the portal at claude.ai/directory/manage by a paid Claude account. It is scanned and then listed as a community connector.
4. **The ChatGPT directory.** Its process changed in 2026 and its current submission pages have not been read yet. That reading is the first task of this step.

### Documentation and privacy pages

The listings need a documentation address and a privacy policy address. The Worker serves both itself, as two plain pages at `https://mcp.symbolicworld.observer/` and `https://mcp.symbolicworld.observer/privacy`. Distribution then does not wait for a site release, and the connector's repository holds everything the connector needs.

Damian reads both pages before the deploy that carries them.

The site gets one small addition, which is the build chat's work: a line that links to the connector's page. It ships with v3.1.0 if the connector is live by then, and with the following release if not. v3.1.0 does not wait for the connector.

## Who does what

- **Claude:** the repository, the code, the tests, the build script, the documentation and privacy pages, the texts for each listing, and the added line in the stats script.
- **Damian:**
  - approves this design
  - says go before the repository is made public and before each deploy
  - adds or approves the DNS entry for `mcp.symbolicworld.observer`
  - tries the connector in his own Claude
  - makes each submission under his accounts and accepts the terms
  - approves the privacy statement

## Decided by Damian on 7 December 2026

1. **The repository:** `damianspendel/symbolic-world-mcp`, public, MIT licence like the atlas code. Making it public still needs his go at the time.
2. **The support contact** shown in the listings: the address the site's `llms.txt` already gives for removal requests. Claude's reading of "all ok", to confirm with him when the listing texts are written.
3. **The listing name:** "An Atlas of C. G. Jung". He typed it as "An Atlas of C.G.Jung". The site and the publisher write the name with spaces, and the listing follows that unless he says otherwise. The Claude directory's address for a listing is permanent once published, so he confirms the exact name and address before submission.

## Calls Claude made, for Damian to check

- A Cloudflare Worker with its own copy of one release's data, updated by one command and one deploy per atlas release.
- The quotes stay out of the connector's repository.
- A removed or corrected quote on the site means a connector deploy in the same step.
- The documentation and privacy pages live on the connector's own address.
- Use is counted as requests per day through the existing stats script, with no count per tool.
- Six tools, as listed, and no free-form query tool.

## Left to the builder

- Tool names, parameter names and the exact shape of each response.
- How the search matches words: identifiers and labels at the least, alternative names if the dataset offers them.
- The size of a page of relations.
- Whether the per-tool count is cheap enough to include.
- The repository's layout and its test tooling.
