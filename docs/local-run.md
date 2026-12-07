# Local run of the connector, 7 December 2026

This file records every tool of the connector exercised against a local `wrangler dev`, with what each call returned. The data is release v3.0.1 of The Symbolic World, built from the public site.

Every quotation and every note is left out of this record. A word count stands in its place, because this repository commits no quotation from the Collected Works. A check after the run compared the record with all 6,882 quotations and 1,501 notes of the release and found none of them in it.

## What ran

```bash
npm run build:data                 # fetch graph.json, check version, counts and checksum, write build/assets
npx wrangler dev --port 8787 --local
npx tsx scripts/exercise.ts --redact   # the official MCP client, 42 calls
bash curl.sh                       # raw HTTP checks, listed below
mcp-inspector --cli http://localhost:8787/mcp --transport http --method tools/list
mcp-inspector --cli http://localhost:8787/mcp --transport http --method tools/call --tool-name <name> --tool-arg <key=value>
```

Versions: wrangler 4.171.1, agents 0.35.0, `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.4.0, MCP Inspector 2.18.0.

## Outcome

- The server lists six tools. Each has a title, `readOnlyHint: true` and `destructiveHint: false`. The longest name has 17 characters.
- The scripted client made 42 calls across the six tools. All returned an answer in 9 ms or less on this machine.
- No call returned more than 10 quotations. The longest answer has 11,638 characters (call 38, the pair with 39 direct relations).
- An unknown concept, relation or family returns "Not in the graph" with the nearest matches, or says that nothing is near (calls 6, 17, 18, 24, 26, 42).
- A relation asked in the wrong direction returns the relations that exist between the two concepts (call 25).
- A volume the release does not cover returns a plain answer that names the covered volumes (call 32).
- Malformed input returns `isError: true` with the reason (calls 7 to 9, 14, 19, 22, 27, 33 to 36, 41).
- The concept with the most relations, `the-unconscious` with 387, pages through 39 pages of 10 (calls 12 and 13).
- Each quotation follows its reference and its claim type. A passage Jung reports or quotes carries "not Jung's own claim" in front of it (call 23).
- The MCP Inspector CLI listed the same six tools and returned the same answers on eight calls.
- The two pages answer at `/` and `/privacy`. The data files have no public address: `/data/...` returns 404.

## What this run does not show

- The refusal of a foreign Host header. `wrangler dev` appears to replace the Host header with the configured domain, so the request with `Host: evil.example` returned 200 here. The test "refuses a Host header that is neither the connector's domain nor a local address" in `test/worker.test.ts` covers the refusal inside workerd.
- Behaviour on Cloudflare: CPU time per request on the free plan, the custom domain, and the response headers Cloudflare adds.
- Claude or ChatGPT as the client. Only the official TypeScript client, curl and the Inspector CLI have called the server.
- The Inspector web interface. Only its CLI ran.

## Raw HTTP checks

Protocol version header `2025-06-18` on the MCP calls.

```text
GET / -> 200 text/html; charset=utf-8
GET /privacy -> 200 text/html; charset=utf-8
HEAD / -> 200 text/html; charset=utf-8
POST / -> 405 text/plain; charset=utf-8
GET /nope -> 404 text/plain; charset=utf-8
GET /data/manifest.json -> 404 text/plain; charset=utf-8
GET /data/concepts/anima.json -> 404 text/plain; charset=utf-8
GET /pages.json -> 404 text/plain; charset=utf-8
GET /mcp -> 405 application/json
DELETE /mcp -> 405 application/json
--- headers of GET /
Cache-Control: public, max-age=300
content-security-policy: default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'
referrer-policy: no-referrer
x-content-type-options: nosniff
--- initialize
event: message
data: {"result":{"protocolVersion":"2025-06-18","capabilities":{"tools":{"listChanged":true}},"serverInfo":{"name":"symbolic-world","title":"An Atlas of C. G. Jung","version":"0.1.0","websiteUrl":"https://symbolicworld.observer"},"instructions":"Read-only access to The Symbolic World, a knowledge graph of C. G. Jung's Collected Works, release v3.0.1. Each relation between two concepts cites a volume and paragraph with a short quotation and a claim type that says whose claim the passage is."},"jsonrpc":"2.0","id":1}


--- unknown tool
event: message
data: {"jsonrpc":"2.0","id":2,"error":{"code":-32602,"message":"Tool run_sparql not found"}}


--- bad JSON
{"jsonrpc":"2.0","error":{"code":-32700,"message":"Parse error: Invalid JSON"},"id":null} [400]
--- prompts/list
event: message
data: {"jsonrpc":"2.0","id":3,"error":{"code":-32601,"message":"Method not found"}}


--- resources/list
event: message
data: {"jsonrpc":"2.0","id":4,"error":{"code":-32601,"message":"Method not found"}}


--- Origin: null
403
--- Origin: https://claude.ai
HTTP/1.1 200 
Access-Control-Allow-Origin: *
--- Host: evil.example
200
--- missing argument (get_references without object)
event: message
data: {"result":{"content":[{"type":"text","text":"Input validation error: Invalid arguments for tool get_references: object: Invalid input: expected string, received undefined"}],"isError":true},"jsonrpc":"2.0","id":8}


```

## MCP Inspector CLI

The first 330 characters of each answer. The Inspector exits with code 5 when a tool returns `isError: true`.

```text
--- tools/list
exit 0
  search_concepts | Search concepts | {'title': 'Search concepts', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
  get_concept | Get a concept and its relations | {'title': 'Get a concept and its relations', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
  get_references | Get the references for a relation | {'title': 'Get the references for a relation', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
  find_by_paragraph | Find relations by volume and paragraph | {'title': 'Find relations by volume and paragraph', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
  find_connections | Find connections between two concepts | {'title': 'Find connections between two concepts', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
  about_atlas | About the atlas | {'title': 'About the atlas', 'readOnlyHint': True, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}
--- tools/call about_atlas 
exit 0
  isError: False | chars: 2280
  An Atlas of C. G. Jung gives read-only access to The Symbolic World, a knowledge graph of C. G. Jung's Collected Works. Each relation links two concepts and cites one or more paragraphs of the Collected Works, each with a short quotation. /  / Release: v3.0.1, dataset generated 2026-12-01. / Size: 1243 concepts, 5134 relations, 6882 r
--- tools/call search_concepts --tool-arg query=anima limit=3
exit 0
  isError: False | chars: 843
  18 concepts match "anima" in release v3.0.1. The 3 closest follow, by closeness of the name and then by number of relations. /  / 1. Anima [anima], Figure, 121 relations /    page https://symbolicworld.observer/concept-anima | permanent identifier https://w3id.org/symbolicworld/node/anima / 2. Anima Mundi [anima-mundi], Figure, 25 relat
--- tools/call get_concept --tool-arg concept=anima
exit 0
  isError: False | chars: 3612
  Anima [anima], Figure. / Other names: Seele. / 121 relations with 177 references, in CW 5, 6, 7, 9i, 9ii, 11, 12, 13, 14, 16. / Addresses: page https://symbolicworld.observer/concept-anima | permanent identifier https://w3id.org/symbolicworld/node/anima /  / Relations per family: personification 11, psychic-effect 11, symbolization 10, pr
--- tools/call get_references --tool-arg subject=the-unconscious relation=compensates object=consciousness page=3
exit 0
  isError: False | chars: 1715
  The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness] / Relation family: psychic-effect (state: assigned). / 26 references. References 21 to 26 follow (page 3 of 3). /  / 21. CW 14, par. 149. Jung asserts (his own voice). /    Quote: "[13 words]" /    Confidence: high. Cross-vendor check: gemini-3
--- tools/call find_by_paragraph --tool-arg volume=9ii paragraph=74
exit 0
  isError: False | chars: 2345
  4 references cite CW 9ii, par. 74 in release v3.0.1. References 1 to 4 follow (page 1 of 1), each with its relation. /  / 1. Christ (as symbol) [christ] lacks The shadow [the-shadow] /    Relation family: privation. /    CW 9ii, par. 74. Jung asserts (his own voice). /    Quote: "[19 words]" /    Confidence: high. Cross-vendor check: gemini
--- tools/call find_connections --tool-arg concept_a=anima concept_b=animus
exit 0
  isError: False | chars: 4957
  Connections between Anima [anima] and Animus [animus] in release v3.0.1. /  / 3 direct relations, in either direction, each with its first reference: / - Animus [animus] contrasts-with Anima [anima] (2 references) /   CW 16, par. 505. Jung asserts (his own voice). Quote: "[20 words]" / - Animus [animus] corresponds-to Anima [anima] (1 ref
--- tools/call get_concept --tool-arg concept=orgone
exit 0
  isError: False | chars: 258
  Not in the graph: no concept is named "orgone" in release v3.0.1. /  / No concept has a similar name. /  / Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
--- tools/call find_by_paragraph --tool-arg volume=42 paragraph=1
exit 5
{"error":{"code":"tool_is_error","message":"Tool 'find_by_paragraph' returned isError:true."}}
  isError: True | chars: 371
  Input not accepted: "42" is no volume of the Collected Works. "volume" takes a number from 1 to 20, with 9i and 9ii for the two parts of volume 9. This release covers CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16. /  / Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quo
```

## Scripted client: the full output

Server: symbolic-world 0.1.0 (An Atlas of C. G. Jung)
Address: http://localhost:8787/mcp

### tools/list: 6 tools

| Name | Title | readOnlyHint | destructiveHint | Name length | Required input |
|---|---|---|---|---|---|
| `search_concepts` | Search concepts | true | false | 15 | query |
| `get_concept` | Get a concept and its relations | true | false | 11 | concept |
| `get_references` | Get the references for a relation | true | false | 14 | subject, relation, object |
| `find_by_paragraph` | Find relations by volume and paragraph | true | false | 17 | volume, paragraph |
| `find_connections` | Find connections between two concepts | true | false | 16 | concept_a, concept_b |
| `about_atlas` | About the atlas | true | false | 11 | none |

- `search_concepts`: Searches the concepts of The Symbolic World, a knowledge graph of C. G. Jung's Collected Works, by identifier, label, alternative name or Latin name. Returns up to 20 matching concepts, each with its identifier, type, number of relations, page address and permanent identifier. Useful for finding the identifier of a concept (the shadow is "the-shadow") before looking up its relations, and for seeing which concepts the atlas has on a theme.
- `get_concept`: Returns one concept of The Symbolic World with its relations to other concepts, grouped by relation family. Each relation comes with its first reference: the volume and paragraph of the Collected Works, the claim type and a short quotation. One call returns 10 relations, with further pages and an optional filter by relation family. Useful for the question of what Jung relates to a concept. An unknown name gets a "not in the graph" answer with the nearest concepts.
- `get_references`: Returns the references for one relation between two concepts in The Symbolic World. Each reference gives the volume and paragraph of the Collected Works, the claim type (Jung's own assertion, a parallel he reports, or a source he quotes), the source where the reference names one, the quotation, the confidence and the cross-vendor check. One call returns up to 10 references. Useful for the question of where Jung states a relation. Subject, relation and object name the relation, as get_concept and find_connections list them. A relation the graph lacks gets a "not in the graph" answer with the relations that do exist between the two concepts.
- `find_by_paragraph`: Returns what The Symbolic World holds for one paragraph of C. G. Jung's Collected Works: the relations that cite it, each with the quotation, the claim type, the confidence and the cross-vendor check. This release covers CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16. For a volume outside the release the answer says so, and for a paragraph that nothing cites it names the nearest cited paragraphs. Useful for checking a citation and for seeing what the atlas draws from a passage.
- `find_connections`: Returns the relations between two concepts in The Symbolic World: the direct relations in both directions, up to 10 of them with their first reference and quotation, and up to 10 shared concepts, which are concepts that have a relation with both. Useful for the question of how Jung connects two concepts, such as the shadow and projection. When the graph holds no relation and no shared concept, the answer says so.
- `about_atlas`: Returns what The Symbolic World is and how to cite it: the release, the number of concepts, relations and references, the volumes of the Collected Works it covers, the claim types, the checks each reference passed, the licence, the DOIs and the citation line. Useful for citing the source and for judging what it covers.

### 1. about_atlas: the source and its citation

Input: `{}`
Result: isError: false, 2280 characters, 0 quotes, 5 ms

```text
An Atlas of C. G. Jung gives read-only access to The Symbolic World, a knowledge graph of C. G. Jung's Collected Works. Each relation links two concepts and cites one or more paragraphs of the Collected Works, each with a short quotation.

Release: v3.0.1, dataset generated 2026-12-01.
Size: 1243 concepts, 5134 relations, 6882 references.
Concept types: Concept 499, Figure 272, Symbol 205, Motif 119, Operation 93, Substance 55.
Volumes covered: CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16. The release holds nothing for other volumes.
References per volume: CW 5: 740; CW 6: 313; CW 7: 361; CW 8: 849; CW 9i: 566; CW 9ii: 386; CW 11: 906; CW 12: 632; CW 13: 582; CW 14: 1066; CW 16: 481.
Relation families: 3995 relations fall in 25 families, and 1139 have no family.

Claim types, which say whose claim a quoted passage is:
- Jung asserts (5334 references): Jung states it in his own voice.
- Jung reports a parallel (1133 references): Jung reports it as the doctrine of another tradition or author, so it is not Jung's own claim.
- Jung quotes a source (415 references): it rests on a source that Jung quotes, so it is not Jung's own claim.

Checks: every reference in this release is marked verified in the dataset, so answers do not repeat that flag. Each reference states its confidence and its cross-vendor check, a second reading by a model from another vendor. Method: https://symbolicworld.observer/method

Licence: the structure, relations, claim typing and metadata are under CC BY 4.0. That licence does not cover the quotations from the Collected Works, which remain with their rights holders.
Citation: Spendel, Damian (2026). The Symbolic World: a knowledge graph of C. G. Jung's Collected Works (v3.0.1) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.24730830
DOI of this release: https://doi.org/10.5281/zenodo.24730830
DOI of all versions: https://doi.org/10.5281/zenodo.21631523

Site: https://symbolicworld.observer
Dataset file: https://symbolicworld.observer/graph.json
Query service (SPARQL): https://symbolicworld.observer/sparql
Removal requests for a quotation: damian.spendel@gmail.com

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 2. search_concepts: a word that is no identifier by itself

Input: `{"query":"shadow"}`
Result: isError: false, 1246 characters, 0 quotes, 8 ms

```text
5 concepts match "shadow" in release v3.0.1.

1. The shadow [the-shadow], Concept, 71 relations
   page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow
2. Confrontation with the shadow [shadow-confrontation], Operation, 9 relations
   page https://symbolicworld.observer/concept-shadow-confrontation | permanent identifier https://w3id.org/symbolicworld/node/shadow-confrontation
3. The Shadow Quaternio [shadow-quaternio], Motif, 2 relations
   page https://symbolicworld.observer/concept-shadow-quaternio | permanent identifier https://w3id.org/symbolicworld/node/shadow-quaternio
4. Shadow of the Self (dark half of totality) [shadow-of-the-self], Concept, 1 relation
   page https://symbolicworld.observer/concept-shadow-of-the-self | permanent identifier https://w3id.org/symbolicworld/node/shadow-of-the-self
5. Umbra solis (shadow of the sun) [umbra-solis], Symbol, 1 relation
   page https://symbolicworld.observer/concept-umbra-solis | permanent identifier https://w3id.org/symbolicworld/node/umbra-solis

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 3. search_concepts: an alternative name

Input: `{"query":"coincidentia oppositorum"}`
Result: isError: false, 483 characters, 0 quotes, 5 ms

```text
1 concept matches "coincidentia oppositorum" in release v3.0.1.

1. Union of opposites [union-of-opposites], Concept, 45 relations
   Other name matched: coincidentia oppositorum
   page https://symbolicworld.observer/concept-union-of-opposites | permanent identifier https://w3id.org/symbolicworld/node/union-of-opposites

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 4. search_concepts: type filter and limit

Input: `{"query":"mercurius","type":"Figure","limit":3}`
Result: isError: false, 399 characters, 0 quotes, 3 ms

```text
1 concept of type Figure matches "mercurius" in release v3.0.1.

1. Mercurius [mercurius], Figure, 175 relations
   page https://symbolicworld.observer/concept-mercurius | permanent identifier https://w3id.org/symbolicworld/node/mercurius

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 5. search_concepts: a misspelt word

Input: `{"query":"shaddow"}`
Result: isError: false, 605 characters, 0 quotes, 9 ms

```text
No concept matches "shaddow" in release v3.0.1.

Nearest names:
1. The shadow [the-shadow], Concept, 71 relations
   page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow
2. The Shadow Quaternio [shadow-quaternio], Motif, 2 relations
   page https://symbolicworld.observer/concept-shadow-quaternio | permanent identifier https://w3id.org/symbolicworld/node/shadow-quaternio

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 6. search_concepts: nothing near

Input: `{"query":"zzzzqqqq"}`
Result: isError: false, 241 characters, 0 quotes, 8 ms

```text
No concept matches "zzzzqqqq" in release v3.0.1.

No concept has a similar name.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 7. search_concepts: malformed: blank query

Input: `{"query":"   "}`
Result: isError: true, 256 characters, 0 quotes, 3 ms

```text
Input not accepted: "query" needs a word or name to look for, such as "shadow" or "coniunctio".

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 8. search_concepts: malformed: limit out of range

Input: `{"query":"anima","limit":500}`
Result: isError: true, 110 characters, 0 quotes, 3 ms

```text
Input validation error: Invalid arguments for tool search_concepts: limit: Too big: expected number to be <=20
```

### 9. search_concepts: malformed: unknown type

Input: `{"query":"anima","type":"Planet"}`
Result: isError: true, 165 characters, 0 quotes, 2 ms

```text
Input validation error: Invalid arguments for tool search_concepts: type: Invalid option: expected one of "Concept"|"Operation"|"Symbol"|"Figure"|"Substance"|"Motif"
```

### 10. get_concept: a concept by identifier

Input: `{"concept":"the-shadow"}`
Result: isError: false, 4602 characters, 10 quotes, 7 ms

```text
The shadow [the-shadow], Concept.
71 relations with 90 references, in CW 5, 7, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow

Relations per family: composition 9, psychic-effect 8, correspondence 7, dependence 4, symbolization 4, generation 3, sequence 3, structural-position 3, classification 2, doctrinal-attribution 2, personification 2, kinship 1, manifestation 1, opposition 1, prefiguration 1, privation 1, projection 1, transformation 1, union 1, no relation family 16.

Relations 1 to 10 of 71 (page 1 of 8), grouped by relation family, each with its first reference:

composition
- The Self [the-self] includes The shadow [the-shadow] (4 references)
  CW 9ii, par. 76. Jung asserts (his own voice). Quote: "[11 words, left out of this record]"
- The shadow [the-shadow] belongs-to The personal unconscious [personal-unconscious] (2 references)
  CW 9i, par. 439. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- Acceptance of oneself [self-acceptance] encompasses The shadow [the-shadow] (2 references)
  CW 11, par. 528. Jung asserts (his own voice). Quote: "[12 words, left out of this record]"
- The shadow [the-shadow] contains Instinct [instinct] (1 reference)
  CW 9ii, par. 423. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- The triad (threeness) [triad] constitutes The shadow [the-shadow] (1 reference)
  CW 9i, par. 439. Jung asserts (his own voice). Quote: "[24 words, left out of this record]"
- The shadow [the-shadow] contains Enantiodromia [enantiodromia] (1 reference)
  CW 9i, par. 488. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"
- Mandala [mandala] contains The shadow [the-shadow] (1 reference)
  CW 9i, par. 597. Jung asserts (his own voice). Quote: "[15 words, left out of this record]"
- The shadow [the-shadow] is-component-of Personality [personality] (1 reference)
  CW 7, par. 78. Jung asserts (his own voice). Quote: "[20 words, left out of this record]"
- The Self [the-self] contains The shadow [the-shadow] (1 reference)
  CW 14, par. 145. Jung asserts (his own voice). Quote: "[20 words, left out of this record]"

psychic-effect
- Consciousness (ego, diurnal psyche) [consciousness] confronts The shadow [the-shadow] (2 references)
  CW 14, par. 514. Jung asserts (his own voice). Quote: "[6 words, left out of this record]"

Concepts named above:
- the-self: page https://symbolicworld.observer/concept-the-self | permanent identifier https://w3id.org/symbolicworld/node/the-self
- personal-unconscious: page https://symbolicworld.observer/concept-personal-unconscious | permanent identifier https://w3id.org/symbolicworld/node/personal-unconscious
- self-acceptance: page https://symbolicworld.observer/concept-self-acceptance | permanent identifier https://w3id.org/symbolicworld/node/self-acceptance
- instinct: page https://symbolicworld.observer/concept-instinct | permanent identifier https://w3id.org/symbolicworld/node/instinct
- triad: page https://symbolicworld.observer/concept-triad | permanent identifier https://w3id.org/symbolicworld/node/triad
- enantiodromia: page https://symbolicworld.observer/concept-enantiodromia | permanent identifier https://w3id.org/symbolicworld/node/enantiodromia
- mandala: page https://symbolicworld.observer/concept-mandala | permanent identifier https://w3id.org/symbolicworld/node/mandala
- personality: page https://symbolicworld.observer/concept-personality | permanent identifier https://w3id.org/symbolicworld/node/personality
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 11. get_concept: a concept by label, resolved

Input: `{"concept":"shadow"}`
Result: isError: false, 4645 characters, 10 quotes, 3 ms

```text
Read "shadow" as The shadow [the-shadow].

The shadow [the-shadow], Concept.
71 relations with 90 references, in CW 5, 7, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow

Relations per family: composition 9, psychic-effect 8, correspondence 7, dependence 4, symbolization 4, generation 3, sequence 3, structural-position 3, classification 2, doctrinal-attribution 2, personification 2, kinship 1, manifestation 1, opposition 1, prefiguration 1, privation 1, projection 1, transformation 1, union 1, no relation family 16.

Relations 1 to 10 of 71 (page 1 of 8), grouped by relation family, each with its first reference:

composition
- The Self [the-self] includes The shadow [the-shadow] (4 references)
  CW 9ii, par. 76. Jung asserts (his own voice). Quote: "[11 words, left out of this record]"
- The shadow [the-shadow] belongs-to The personal unconscious [personal-unconscious] (2 references)
  CW 9i, par. 439. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- Acceptance of oneself [self-acceptance] encompasses The shadow [the-shadow] (2 references)
  CW 11, par. 528. Jung asserts (his own voice). Quote: "[12 words, left out of this record]"
- The shadow [the-shadow] contains Instinct [instinct] (1 reference)
  CW 9ii, par. 423. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- The triad (threeness) [triad] constitutes The shadow [the-shadow] (1 reference)
  CW 9i, par. 439. Jung asserts (his own voice). Quote: "[24 words, left out of this record]"
- The shadow [the-shadow] contains Enantiodromia [enantiodromia] (1 reference)
  CW 9i, par. 488. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"
- Mandala [mandala] contains The shadow [the-shadow] (1 reference)
  CW 9i, par. 597. Jung asserts (his own voice). Quote: "[15 words, left out of this record]"
- The shadow [the-shadow] is-component-of Personality [personality] (1 reference)
  CW 7, par. 78. Jung asserts (his own voice). Quote: "[20 words, left out of this record]"
- The Self [the-self] contains The shadow [the-shadow] (1 reference)
  CW 14, par. 145. Jung asserts (his own voice). Quote: "[20 words, left out of this record]"

psychic-effect
- Consciousness (ego, diurnal psyche) [consciousness] confronts The shadow [the-shadow] (2 references)
  CW 14, par. 514. Jung asserts (his own voice). Quote: "[6 words, left out of this record]"

Concepts named above:
- the-self: page https://symbolicworld.observer/concept-the-self | permanent identifier https://w3id.org/symbolicworld/node/the-self
- personal-unconscious: page https://symbolicworld.observer/concept-personal-unconscious | permanent identifier https://w3id.org/symbolicworld/node/personal-unconscious
- self-acceptance: page https://symbolicworld.observer/concept-self-acceptance | permanent identifier https://w3id.org/symbolicworld/node/self-acceptance
- instinct: page https://symbolicworld.observer/concept-instinct | permanent identifier https://w3id.org/symbolicworld/node/instinct
- triad: page https://symbolicworld.observer/concept-triad | permanent identifier https://w3id.org/symbolicworld/node/triad
- enantiodromia: page https://symbolicworld.observer/concept-enantiodromia | permanent identifier https://w3id.org/symbolicworld/node/enantiodromia
- mandala: page https://symbolicworld.observer/concept-mandala | permanent identifier https://w3id.org/symbolicworld/node/mandala
- personality: page https://symbolicworld.observer/concept-personality | permanent identifier https://w3id.org/symbolicworld/node/personality
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 12. get_concept: the concept with the most relations, page 1

Input: `{"concept":"the-unconscious"}`
Result: isError: false, 5128 characters, 10 quotes, 3 ms

```text
The unconscious [the-unconscious], Concept.
Other names: objective psyche.
387 relations with 586 references, in CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious

Relations per family: psychic-effect 61, generation 60, symbolization 41, composition 21, structural-position 16, instrumentality 14, personification 12, correspondence 11, projection 11, doctrinal-attribution 9, dependence 8, manifestation 7, union 7, telos 5, archetypal-identity 4, privation 4, separation 3, opposition 2, transformation 2, classification 1, sequence 1, no relation family 87.

Relations 1 to 10 of 387 (page 1 of 39), grouped by relation family, each with its first reference:

psychic-effect
- The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness] (26 references)
  CW 14, par. 184. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- The fourth or 'inferior' function, taboo and contaminated with the unconscious, personified by the anima [inferior-function] is-contaminated-with The unconscious [the-unconscious] (3 references)
  CW 12, par. 193. Jung asserts (his own voice). Quote: "[21 words, left out of this record]"
- The unconscious [the-unconscious] breaks-into Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 8, par. 138. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"
- The unconscious [the-unconscious] frustrates Will (freedom of choice) [will] (3 references)
  CW 8, par. 296. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim). Quote: "[20 words, left out of this record]"
- The unconscious [the-unconscious] affects Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 16, par. 126. Jung asserts (his own voice). Quote: "[23 words, left out of this record]"
- Abaissement du niveau mental [abaissement-du-niveau-mental] releases The unconscious [the-unconscious] (2 references)
  CW 9i, par. 263. Jung asserts (his own voice). Quote: "[21 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] suppresses The unconscious [the-unconscious] (2 references)
  CW 9i, par. 521. Jung asserts (his own voice). Quote: "[23 words, left out of this record]"
- Regression of libido [regression] activates The unconscious [the-unconscious] (2 references)
  CW 8, par. 66. Jung asserts (his own voice). Quote: "[14 words, left out of this record]"
- The unconscious [the-unconscious] withdraws Libido (psychic energy) [libido] (2 references)
  CW 7, par. 344. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- The unconscious [the-unconscious] balances One-sidedness of consciousness [one-sidedness] (2 references)
  CW 6, par. 694. Jung asserts (his own voice). Quote: "[19 words, left out of this record]"

Concepts named above:
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- inferior-function: page https://symbolicworld.observer/concept-inferior-function | permanent identifier https://w3id.org/symbolicworld/node/inferior-function
- will: page https://symbolicworld.observer/concept-will | permanent identifier https://w3id.org/symbolicworld/node/will
- abaissement-du-niveau-mental: page https://symbolicworld.observer/concept-abaissement-du-niveau-mental | permanent identifier https://w3id.org/symbolicworld/node/abaissement-du-niveau-mental
- regression: page https://symbolicworld.observer/concept-regression | permanent identifier https://w3id.org/symbolicworld/node/regression
- libido: page https://symbolicworld.observer/concept-libido | permanent identifier https://w3id.org/symbolicworld/node/libido
- one-sidedness: page https://symbolicworld.observer/concept-one-sidedness | permanent identifier https://w3id.org/symbolicworld/node/one-sidedness

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 13. get_concept: its last page

Input: `{"concept":"the-unconscious","page":39}`
Result: isError: false, 3863 characters, 7 quotes, 3 ms

```text
The unconscious [the-unconscious], Concept.
Other names: objective psyche.
387 relations with 586 references, in CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious

Relations per family: psychic-effect 61, generation 60, symbolization 41, composition 21, structural-position 16, instrumentality 14, personification 12, correspondence 11, projection 11, doctrinal-attribution 9, dependence 8, manifestation 7, union 7, telos 5, archetypal-identity 4, privation 4, separation 3, opposition 2, transformation 2, classification 1, sequence 1, no relation family 87.

Relations 381 to 387 of 387 (page 39 of 39), grouped by relation family, each with its first reference:

no relation family
- The unconscious [the-unconscious] predicates Eternity (relative timelessness) [eternity] (1 reference)
  CW 12, par. 135. Jung asserts (his own voice). Quote: "[12 words, left out of this record]"
- The unconscious [the-unconscious] becomes-counterpart-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
  CW 12, par. 225. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- The unconscious [the-unconscious] offers Philosophic gold (aurum non vulgi) [philosophic-gold] (1 reference)
  CW 12, par. 247. Jung asserts (his own voice). Quote: "[9 words, left out of this record]"
- The vertical (height and depth in the dream mandalas) [the-vertical] corresponds-to The unconscious [the-unconscious] (1 reference)
  CW 12, par. 291. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- Inner dialogue with the 'other' voice [inner-dialogue] comes-to-terms-with The unconscious [the-unconscious] (1 reference)
  CW 12, par. 390. Jung asserts (his own voice). Quote: "[15 words, left out of this record]"
- The unconscious [the-unconscious] shows-identity-of The opposites [the-opposites] (1 reference)
  CW 12, par. 398. Jung asserts (his own voice). Quote: "[15 words, left out of this record]"
- Angel [angel] transmits-contents-of The unconscious [the-unconscious] (1 reference)
  CW 13, par. 108. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"

Concepts named above:
- eternity: page https://symbolicworld.observer/concept-eternity | permanent identifier https://w3id.org/symbolicworld/node/eternity
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- philosophic-gold: page https://symbolicworld.observer/concept-philosophic-gold | permanent identifier https://w3id.org/symbolicworld/node/philosophic-gold
- the-vertical: page https://symbolicworld.observer/concept-the-vertical | permanent identifier https://w3id.org/symbolicworld/node/the-vertical
- inner-dialogue: page https://symbolicworld.observer/concept-inner-dialogue | permanent identifier https://w3id.org/symbolicworld/node/inner-dialogue
- the-opposites: page https://symbolicworld.observer/concept-the-opposites | permanent identifier https://w3id.org/symbolicworld/node/the-opposites
- angel: page https://symbolicworld.observer/concept-angel | permanent identifier https://w3id.org/symbolicworld/node/angel

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 14. get_concept: a page past the end

Input: `{"concept":"the-unconscious","page":40}`
Result: isError: true, 276 characters, 0 quotes, 3 ms

```text
Input not accepted: page 40 does not exist. These 387 relations of The unconscious [the-unconscious] fill 39 pages.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 15. get_concept: one relation family

Input: `{"concept":"the-unconscious","family":"opposition"}`
Result: isError: false, 1864 characters, 2 quotes, 3 ms

```text
The unconscious [the-unconscious], Concept.
Other names: objective psyche.
387 relations with 586 references, in CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious

Relations per family: psychic-effect 61, generation 60, symbolization 41, composition 21, structural-position 16, instrumentality 14, personification 12, correspondence 11, projection 11, doctrinal-attribution 9, dependence 8, manifestation 7, union 7, telos 5, archetypal-identity 4, privation 4, separation 3, opposition 2, transformation 2, classification 1, sequence 1, no relation family 87.

Relations 1 to 2 of 2 in the family opposition (page 1 of 1), grouped by relation family, each with its first reference:

opposition
- The unconscious [the-unconscious] opposes Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 7, par. 12. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- Religion [religion] defends-against The unconscious [the-unconscious] (1 reference)
  CW 11, par. 531. Jung asserts (his own voice). Quote: "[21 words, left out of this record]"

Concepts named above:
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- religion: page https://symbolicworld.observer/concept-religion | permanent identifier https://w3id.org/symbolicworld/node/religion

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 16. get_concept: the relations without a family

Input: `{"concept":"the-unconscious","family":"none"}`
Result: isError: false, 4702 characters, 10 quotes, 4 ms

```text
The unconscious [the-unconscious], Concept.
Other names: objective psyche.
387 relations with 586 references, in CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.
Addresses: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious

Relations per family: psychic-effect 61, generation 60, symbolization 41, composition 21, structural-position 16, instrumentality 14, personification 12, correspondence 11, projection 11, doctrinal-attribution 9, dependence 8, manifestation 7, union 7, telos 5, archetypal-identity 4, privation 4, separation 3, opposition 2, transformation 2, classification 1, sequence 1, no relation family 87.

Relations 1 to 10 of 87 without a relation family (page 1 of 9), grouped by relation family, each with its first reference:

no relation family
- The unconscious [the-unconscious] comprises The collective unconscious [collective-unconscious] (4 references)
  CW 7, par. 103. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- Myth and fairytale [myth] arises-from The unconscious [the-unconscious] (3 references)
  CW 8, par. 71. Jung asserts (his own voice). Quote: "[21 words, left out of this record]"
- Dream [dream] conveys The unconscious [the-unconscious] (3 references)
  CW 8, par. 477. Jung asserts (his own voice). Quote: "[8 words, left out of this record]"
- Dream [dream] mirrors The unconscious [the-unconscious] (3 references)
  CW 11, par. 37. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- The unconscious [the-unconscious] comprises The personal unconscious [personal-unconscious] (3 references)
  CW 7, par. 103. Jung asserts (his own voice). Quote: "[24 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] descends-into The unconscious [the-unconscious] (2 references)
  CW 9i, par. 40. Jung asserts (his own voice). Quote: "[11 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] collaborates-with The unconscious [the-unconscious] (2 references)
  CW 8, par. 167. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"
- The ego [the-ego] confronts The unconscious [the-unconscious] (2 references)
  CW 8, par. 181. Jung asserts (his own voice). Quote: "[25 words, left out of this record]"
- The primitive mentality [primitive-mentality] fears The unconscious [the-unconscious] (2 references)
  CW 11, par. 28. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- The unconscious [the-unconscious] surpasses Consciousness (ego, diurnal psyche) [consciousness] (2 references)
  CW 11, par. 63. Jung asserts (his own voice). Quote: "[18 words, left out of this record]"

Concepts named above:
- collective-unconscious: page https://symbolicworld.observer/concept-collective-unconscious | permanent identifier https://w3id.org/symbolicworld/node/collective-unconscious
- myth: page https://symbolicworld.observer/concept-myth | permanent identifier https://w3id.org/symbolicworld/node/myth
- dream: page https://symbolicworld.observer/concept-dream | permanent identifier https://w3id.org/symbolicworld/node/dream
- personal-unconscious: page https://symbolicworld.observer/concept-personal-unconscious | permanent identifier https://w3id.org/symbolicworld/node/personal-unconscious
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- the-ego: page https://symbolicworld.observer/concept-the-ego | permanent identifier https://w3id.org/symbolicworld/node/the-ego
- primitive-mentality: page https://symbolicworld.observer/concept-primitive-mentality | permanent identifier https://w3id.org/symbolicworld/node/primitive-mentality

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 17. get_concept: an unknown family

Input: `{"concept":"the-unconscious","family":"bogus"}`
Result: isError: false, 719 characters, 0 quotes, 3 ms

```text
Not in the graph: The unconscious [the-unconscious] has no relation in a family named "bogus" in release v3.0.1.

Its relations per family: psychic-effect 61, generation 60, symbolization 41, composition 21, structural-position 16, instrumentality 14, personification 12, correspondence 11, projection 11, doctrinal-attribution 9, dependence 8, manifestation 7, union 7, telos 5, archetypal-identity 4, privation 4, separation 3, opposition 2, transformation 2, classification 1, sequence 1, no relation family 87. The group without a family is named "none".

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 18. get_concept: an unknown concept

Input: `{"concept":"orgone"}`
Result: isError: false, 258 characters, 0 quotes, 9 ms

```text
Not in the graph: no concept is named "orgone" in release v3.0.1.

No concept has a similar name.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 19. get_concept: malformed: empty concept

Input: `{"concept":""}`
Result: isError: true, 243 characters, 0 quotes, 3 ms

```text
Input not accepted: "concept" needs a concept identifier or name, such as "anima".

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 20. get_references: the relation with the most references, page 1

Input: `{"subject":"the-unconscious","relation":"compensates","object":"consciousness"}`
Result: isError: false, 3223 characters, 10 quotes, 4 ms

```text
The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness]
Relation family: psychic-effect (state: assigned).
26 references. References 1 to 10 follow (page 1 of 3).

1. CW 14, par. 184. Jung asserts (his own voice).
   Quote: "[16 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (E7 full-volume audit, rubric-free, 2026-07-27).
2. CW 11, par. 35. Jung asserts (his own voice).
   Quote: "[9 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-1, PASS, 2026-10-13).
3. CW 11, par. 27. Jung asserts (his own voice).
   Quote: "[17 words, left out of this record]"
   Confidence: medium. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-1, PASS, 2026-10-13).
4. CW 11, par. 713. Jung asserts (his own voice).
   Quote: "[13 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-10, PASS, 2026-10-23).
5. CW 11, par. 779. Jung asserts (his own voice).
   Quote: "[20 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-11, PASS, 2026-10-23).
6. CW 11, par. 780. Jung asserts (his own voice).
   Quote: "[11 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-11, PASS, 2026-10-23).
7. CW 11, par. 899. Jung asserts (his own voice).
   Quote: "[7 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw11-13, PASS, 2026-10-23).
8. CW 5, par. 62. Jung asserts (his own voice).
   Quote: "[15 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-1, PASS, 2026-10-28).
9. CW 5, par. 98. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-2, PASS, 2026-10-29).
10. CW 5, par. 575. Jung asserts (his own voice).
   Quote: "[13 words, left out of this record]"
   Confidence: medium. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-9, PASS, 2026-10-30).

Concepts named above:
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 21. get_references: its last page

Input: `{"subject":"the-unconscious","relation":"compensates","object":"consciousness","page":3}`
Result: isError: false, 2295 characters, 6 quotes, 4 ms

```text
The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness]
Relation family: psychic-effect (state: assigned).
26 references. References 21 to 26 follow (page 3 of 3).

21. CW 14, par. 149. Jung asserts (his own voice).
   Quote: "[13 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-3, PASS, 2026-11-11).
22. CW 14, par. 314. Jung asserts (his own voice).
   Quote: "[23 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-5, PASS, 2026-11-11).
23. CW 14, par. 514. Jung asserts (his own voice).
   Quote: "[14 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-8, PASS, 2026-11-12).
24. CW 12, par. 26. Jung asserts (his own voice).
   Quote: "[17 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw12-1, PASS, 2026-11-12).
25. CW 12, par. 48. Jung asserts (his own voice).
   Quote: "[15 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw12-1, PASS, 2026-11-12).
26. CW 12, par. 51. Jung asserts (his own voice).
   Quote: "[19 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw12-1, PASS, 2026-11-12).

Concepts named above:
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 22. get_references: a page past the end

Input: `{"subject":"the-unconscious","relation":"compensates","object":"consciousness","page":4}`
Result: isError: true, 252 characters, 0 quotes, 3 ms

```text
Input not accepted: page 4 does not exist. The 26 references of this relation fill 3 pages.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 23. get_references: a relation with reported and quoted passages

Input: `{"subject":"nigredo","relation":"precedes","object":"albedo"}`
Result: isError: false, 2892 characters, 7 quotes, 3 ms

```text
Nigredo [nigredo] precedes Albedo [albedo]
Relation family: sequence (state: assigned).
7 references. References 1 to 7 follow (page 1 of 1).

1. CW 16, par. 493. Jung asserts (his own voice).
   Quote: "[7 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (post-merge due diligence, xv-unstamped-103, PASS, 2026-11-26).
2. CW 16, par. 515. Jung quotes a source (the passage rests on a source Jung quotes, not Jung's own claim). Source: John Pordage.
   Quote: "[14 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw16-8, PASS, 2026-11-07).
3. CW 14, par. 82. Jung asserts (his own voice).
   Quote: "[13 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-2, PASS, 2026-11-11).
4. CW 14, par. 253. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim). Source: the alchemists.
   Quote: "[15 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-4, PASS, 2026-11-11).
5. CW 14, par. 440. Jung quotes a source (the passage rests on a source Jung quotes, not Jung's own claim). Source: Ripley, Cantilena.
   Quote: "[17 words, left out of this record]"
   Confidence: medium. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw14-7, PASS, 2026-11-12).
6. CW 12, par. 333. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim). Source: the alchemical authors as Jung summarizes them.
   Quote: "[20 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw12-5, PASS, 2026-11-12).
7. CW 13, par. 89. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim). Source: alchemical tradition as reported by Jung.
   Quote: "[13 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw13-2, PASS, 2026-11-13).
   Note: [left out of this record]

Concepts named above:
- nigredo: page https://symbolicworld.observer/concept-nigredo | permanent identifier https://w3id.org/symbolicworld/node/nigredo
- albedo: page https://symbolicworld.observer/concept-albedo | permanent identifier https://w3id.org/symbolicworld/node/albedo

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 24. get_references: an unknown relation

Input: `{"subject":"the-shadow","relation":"devours","object":"projection"}`
Result: isError: false, 797 characters, 0 quotes, 3 ms

```text
Not in the graph: release v3.0.1 holds no relation "devours" from The shadow [the-shadow] to Projection [projection].

Relations the graph holds between the two concepts (2):
- The shadow [the-shadow] disposed-of-through Projection [projection] (1 reference)
- The shadow [the-shadow] reappears-as Projection [projection] (1 reference)

Concepts named above:
- the-shadow: page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow
- projection: page https://symbolicworld.observer/concept-projection | permanent identifier https://w3id.org/symbolicworld/node/projection

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 25. get_references: a relation asked in the wrong direction

Input: `{"subject":"consciousness","relation":"compensates","object":"the-unconscious"}`
Result: isError: false, 5484 characters, 0 quotes, 3 ms

```text
Not in the graph: release v3.0.1 holds no relation "compensates" from Consciousness (ego, diurnal psyche) [consciousness] to The unconscious [the-unconscious].

The relation exists in the other direction: The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness] (26 references).

Relations the graph holds between the two concepts (39):
- Consciousness (ego, diurnal psyche) [consciousness] continuous-with The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] integrates The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] is-in-the-perilous-descent-overpowered-by The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] descends-into The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] grows-out-of The unconscious [the-unconscious] (3 references)
- Consciousness (ego, diurnal psyche) [consciousness] suppresses The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] reconnects-with The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] inhibits The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] dissociates-from The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] collaborates-with The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] arises-from The unconscious [the-unconscious] (3 references)
- Consciousness (ego, diurnal psyche) [consciousness] depends-on The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] emerges-from The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] reborn-from The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] renewed-through The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] unites-with The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] rests-on The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] gives-birth-to Consciousness (ego, diurnal psyche) [consciousness] (3 references)
- The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness] (26 references)
- The unconscious [the-unconscious] is-a-largely-autonomous-psychic-system-for-compensating-the-biases-and-aberrations-of-the-conscious-attitude-namely-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] overwhelms Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] nourishes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] eludes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] breaks-into Consciousness (ego, diurnal psyche) [consciousness] (3 references)
- The unconscious [the-unconscious] resembles Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] rivals Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] surpasses Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] is-independent-of Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] obtrudes-upon Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] strives-toward Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] is-matrix-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] checks Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] affects Consciousness (ego, diurnal psyche) [consciousness] (3 references)
- The unconscious [the-unconscious] opposes Consciousness (ego, diurnal psyche) [consciousness] (3 references)
- The unconscious [the-unconscious] complements Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] becomes-counterpart-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] joins-forces-with Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] becomes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] disintegrates Consciousness (ego, diurnal psyche) [consciousness] (2 references)

Concepts named above:
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 26. get_references: an unknown concept

Input: `{"subject":"orgone","relation":"is","object":"anima"}`
Result: isError: false, 258 characters, 0 quotes, 7 ms

```text
Not in the graph: no concept is named "orgone" in release v3.0.1.

No concept has a similar name.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 27. get_references: malformed: no relation

Input: `{"subject":"anima","object":"animus"}`
Result: isError: true, 127 characters, 0 quotes, 2 ms

```text
Input validation error: Invalid arguments for tool get_references: relation: Invalid input: expected string, received undefined
```

### 28. find_by_paragraph: a cited paragraph

Input: `{"volume":"9ii","paragraph":74}`
Result: isError: false, 2664 characters, 4 quotes, 3 ms

```text
4 references cite CW 9ii, par. 74 in release v3.0.1. References 1 to 4 follow (page 1 of 1), each with its relation.

1. Christ (as symbol) [christ] lacks The shadow [the-shadow]
   Relation family: privation.
   CW 9ii, par. 74. Jung asserts (his own voice).
   Quote: "[19 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw9ii-2, SUPPORTED, 2026-08-05).
2. Origen [origen] first-propounded Privatio boni [privatio-boni]
   Relation family: doctrinal-attribution.
   CW 9ii, par. 74. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim).
   Quote: "[10 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw9ii-2, SUPPORTED, 2026-08-05).
3. Privatio boni [privatio-boni] reduces-evil-to-a-mere-diminution-of Good (bonum) [good]
   Relation family: privation.
   CW 9ii, par. 74. Jung asserts (his own voice).
   Quote: "[14 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw9ii-2, SUPPORTED, 2026-08-05).
4. Privatio boni [privatio-boni] led-in-certain-protestant-sects-to-the-elimination-of The Devil / Satan [the-devil]
   Relation family: no relation family.
   CW 9ii, par. 74. Jung asserts (his own voice).
   Quote: "[14 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw9ii-2, SUPPORTED, 2026-08-05).

Concepts named above:
- christ: page https://symbolicworld.observer/concept-christ | permanent identifier https://w3id.org/symbolicworld/node/christ
- the-shadow: page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow
- origen: page https://symbolicworld.observer/concept-origen | permanent identifier https://w3id.org/symbolicworld/node/origen
- privatio-boni: page https://symbolicworld.observer/concept-privatio-boni | permanent identifier https://w3id.org/symbolicworld/node/privatio-boni
- good: page https://symbolicworld.observer/concept-good | permanent identifier https://w3id.org/symbolicworld/node/good
- the-devil: page https://symbolicworld.observer/concept-the-devil | permanent identifier https://w3id.org/symbolicworld/node/the-devil

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 29. find_by_paragraph: the most cited paragraph, page 1

Input: `{"volume":"CW 5","paragraph":671}`
Result: isError: false, 6196 characters, 10 quotes, 3 ms

```text
11 references cite CW 5, par. 671 in release v3.0.1. References 1 to 10 follow (page 1 of 2), each with its relation.

1. The Sacrifice [the-sacrifice] transforms Libido (psychic energy) [libido]
   Relation family: psychic-effect.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (post-merge due diligence, xv-unstamped-103, PASS, 2026-11-26).
2. Christ (as symbol) [christ] unites-with The Mother (figure/imago) [the-mother]
   Relation family: union.
   CW 5, par. 671. Jung reports a parallel (the doctrine of another tradition or author, not Jung's own claim).
   Quote: "[18 words, left out of this record]"
   Confidence: medium. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
3. The Sacrifice [the-sacrifice] gives-up Libido (psychic energy) [libido]
   Relation family: no relation family.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, FINDING-adjudicated, 2026-10-30).
4. The snake/serpent as agent of transformation and renewal (healing serpent, Kundalini serpent, the snakes in the four corners) [serpent] symbolizes Fear [fear]
   Relation family: symbolization.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
5. Bull (Mithraic) [bull] symbolizes The Hero [the-hero]
   Relation family: symbolization.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
6. The snake/serpent as agent of transformation and renewal (healing serpent, Kundalini serpent, the snakes in the four corners) [serpent] symbolizes The Hero [the-hero]
   Relation family: symbolization.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[18 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
7. The snake/serpent as agent of transformation and renewal (healing serpent, Kundalini serpent, the snakes in the four corners) [serpent] stands-for The Terrible Mother [terrible-mother]
   Relation family: symbolization.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[19 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
8. Mithras (god of the Mithraic mysteries) [mithras] sacrifices-to The Terrible Mother [terrible-mother]
   Relation family: no relation family.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[17 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
9. The unconscious [the-unconscious] attracts Psychic energy [psychic-energy]
   Relation family: psychic-effect.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[10 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).
10. The Sacrifice [the-sacrifice] makes-possible Union of opposites [union-of-opposites]
   Relation family: instrumentality.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[13 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).

Concepts named above:
- the-sacrifice: page https://symbolicworld.observer/concept-the-sacrifice | permanent identifier https://w3id.org/symbolicworld/node/the-sacrifice
- libido: page https://symbolicworld.observer/concept-libido | permanent identifier https://w3id.org/symbolicworld/node/libido
- christ: page https://symbolicworld.observer/concept-christ | permanent identifier https://w3id.org/symbolicworld/node/christ
- the-mother: page https://symbolicworld.observer/concept-the-mother | permanent identifier https://w3id.org/symbolicworld/node/the-mother
- serpent: page https://symbolicworld.observer/concept-serpent | permanent identifier https://w3id.org/symbolicworld/node/serpent
- fear: page https://symbolicworld.observer/concept-fear | permanent identifier https://w3id.org/symbolicworld/node/fear
- bull: page https://symbolicworld.observer/concept-bull | permanent identifier https://w3id.org/symbolicworld/node/bull
- the-hero: page https://symbolicworld.observer/concept-the-hero | permanent identifier https://w3id.org/symbolicworld/node/the-hero
- terrible-mother: page https://symbolicworld.observer/concept-terrible-mother | permanent identifier https://w3id.org/symbolicworld/node/terrible-mother
- mithras: page https://symbolicworld.observer/concept-mithras | permanent identifier https://w3id.org/symbolicworld/node/mithras
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- psychic-energy: page https://symbolicworld.observer/concept-psychic-energy | permanent identifier https://w3id.org/symbolicworld/node/psychic-energy
- union-of-opposites: page https://symbolicworld.observer/concept-union-of-opposites | permanent identifier https://w3id.org/symbolicworld/node/union-of-opposites

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 30. find_by_paragraph: its second page

Input: `{"volume":"5","paragraph":671,"page":2}`
Result: isError: false, 936 characters, 1 quotes, 3 ms

```text
11 references cite CW 5, par. 671 in release v3.0.1. Reference 11 follows (page 2 of 2), with its relation.

11. The Hero [the-hero] regenerates-through The Sacrifice [the-sacrifice]
   Relation family: instrumentality.
   CW 5, par. 671. Jung asserts (his own voice).
   Quote: "[15 words, left out of this record]"
   Confidence: high. Cross-vendor check: gemini-3.1-pro (pre-merge, b-cw5-10, PASS, 2026-10-30).

Concepts named above:
- the-hero: page https://symbolicworld.observer/concept-the-hero | permanent identifier https://w3id.org/symbolicworld/node/the-hero
- the-sacrifice: page https://symbolicworld.observer/concept-the-sacrifice | permanent identifier https://w3id.org/symbolicworld/node/the-sacrifice

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 31. find_by_paragraph: a paragraph nothing cites

Input: `{"volume":"14","paragraph":10000}`
Result: isError: false, 345 characters, 0 quotes, 3 ms

```text
Nothing in the graph cites CW 14, par. 10000 in release v3.0.1.

CW 14 is covered: 1066 references cite 540 paragraphs of it, from par. 1 to par. 792. Nearest cited: par. 792 (before).

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 32. find_by_paragraph: a volume the data does not cover

Input: `{"volume":"18","paragraph":5}`
Result: isError: false, 322 characters, 0 quotes, 2 ms

```text
Release v3.0.1 does not cover CW 18, so the graph holds nothing for any paragraph of that volume. This release covers CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 33. find_by_paragraph: malformed: volume 9 without its part

Input: `{"volume":"9","paragraph":1}`
Result: isError: true, 253 characters, 0 quotes, 3 ms

```text
Input not accepted: volume 9 of the Collected Works has two parts. "volume" takes 9i or 9ii.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 34. find_by_paragraph: malformed: no such volume

Input: `{"volume":"42","paragraph":1}`
Result: isError: true, 371 characters, 0 quotes, 2 ms

```text
Input not accepted: "42" is no volume of the Collected Works. "volume" takes a number from 1 to 20, with 9i and 9ii for the two parts of volume 9. This release covers CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14, 16.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 35. find_by_paragraph: malformed: negative paragraph

Input: `{"volume":"14","paragraph":-3}`
Result: isError: true, 117 characters, 0 quotes, 2 ms

```text
Input validation error: Invalid arguments for tool find_by_paragraph: paragraph: Too small: expected number to be >=1
```

### 36. find_by_paragraph: malformed: paragraph as a word

Input: `{"volume":"14","paragraph":"ten"}`
Result: isError: true, 128 characters, 0 quotes, 2 ms

```text
Input validation error: Invalid arguments for tool find_by_paragraph: paragraph: Invalid input: expected number, received string
```

### 37. find_connections: the design's example question

Input: `{"concept_a":"shadow","concept_b":"projection"}`
Result: isError: false, 4991 characters, 2 quotes, 4 ms

```text
Read "shadow" as The shadow [the-shadow].

Connections between The shadow [the-shadow] and Projection [projection] in release v3.0.1.

2 direct relations, in either direction, each with its first reference:
- The shadow [the-shadow] disposed-of-through Projection [projection] (1 reference)
  CW 12, par. 36. Jung asserts (his own voice). Quote: "[18 words, left out of this record]"
- The shadow [the-shadow] reappears-as Projection [projection] (1 reference)
  CW 9i, par. 477. Jung asserts (his own voice). Quote: "[23 words, left out of this record]"

11 shared concepts (a concept that has a relation with both). The 10 with the most references on their weaker side:
- Anima [anima]
  The shadow [the-shadow] precedes Anima [anima] (1 reference), and 1 more relation
  Anima [anima] operates-through Projection [projection] (7 references), and 1 more relation
- The unconscious [the-unconscious]
  The shadow [the-shadow] is-uppermost-layer-of The unconscious [the-unconscious] (1 reference), and 1 more relation
  The unconscious [the-unconscious] produces Projection [projection] (3 references), and 4 more relations
- Individuation [individuation]
  The shadow [the-shadow] first-stage-of Individuation [individuation] (3 references), and 1 more relation
  Individuation [individuation] integrates Projection [projection] (1 reference), and 1 more relation
- The Self [the-self]
  The Self [the-self] includes The shadow [the-shadow] (4 references), and 3 more relations
  The Self [the-self] is-perceived-through Projection [projection] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness]
  Consciousness (ego, diurnal psyche) [consciousness] confronts The shadow [the-shadow] (2 references), and 2 more relations
  Consciousness (ego, diurnal psyche) [consciousness] develops-in-civilized-man-by-the-acquisition-of-knowledge-and-by-the-withdrawal-of Projection [projection] (1 reference)
- Sol niger (black sun) [sol-niger]
  Sol niger (black sun) [sol-niger] corresponds-to The shadow [the-shadow] (2 references), and 1 more relation
  Sol niger (black sun) [sol-niger] appears-in Projection [projection] (1 reference)
- Animus [animus]
  The shadow [the-shadow] precedes Animus [animus] (1 reference)
  Animus [animus] operates-through Projection [projection] (1 reference), and 1 more relation
- Archetype (archetype-as-such) [archetype]
  The shadow [the-shadow] is-a Archetype (archetype-as-such) [archetype] (1 reference)
  Archetype (archetype-as-such) [archetype] acquires-form-through Projection [projection] (1 reference), and 1 more relation
- Faust (Goethe) [faust]
  Faust (Goethe) [faust] illustrates The shadow [the-shadow] (1 reference)
  Faust (Goethe) [faust] recognizes Projection [projection] (1 reference)
- Mass psyche / mass man [mass-psyche]
  Mass psyche / mass man [mass-psyche] mobilizes The shadow [the-shadow] (1 reference)
  Projection [projection] leads-to-destructive-mass-psychoses-of Mass psyche / mass man [mass-psyche] (1 reference)

Concepts named above:
- the-shadow: page https://symbolicworld.observer/concept-the-shadow | permanent identifier https://w3id.org/symbolicworld/node/the-shadow
- projection: page https://symbolicworld.observer/concept-projection | permanent identifier https://w3id.org/symbolicworld/node/projection
- anima: page https://symbolicworld.observer/concept-anima | permanent identifier https://w3id.org/symbolicworld/node/anima
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- individuation: page https://symbolicworld.observer/concept-individuation | permanent identifier https://w3id.org/symbolicworld/node/individuation
- the-self: page https://symbolicworld.observer/concept-the-self | permanent identifier https://w3id.org/symbolicworld/node/the-self
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- sol-niger: page https://symbolicworld.observer/concept-sol-niger | permanent identifier https://w3id.org/symbolicworld/node/sol-niger
- animus: page https://symbolicworld.observer/concept-animus | permanent identifier https://w3id.org/symbolicworld/node/animus
- archetype: page https://symbolicworld.observer/concept-archetype | permanent identifier https://w3id.org/symbolicworld/node/archetype
- faust: page https://symbolicworld.observer/concept-faust | permanent identifier https://w3id.org/symbolicworld/node/faust
- mass-psyche: page https://symbolicworld.observer/concept-mass-psyche | permanent identifier https://w3id.org/symbolicworld/node/mass-psyche

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 38. find_connections: the pair with the most direct relations

Input: `{"concept_a":"the-unconscious","concept_b":"consciousness"}`
Result: isError: false, 11638 characters, 10 quotes, 4 ms

```text
Connections between The unconscious [the-unconscious] and Consciousness (ego, diurnal psyche) [consciousness] in release v3.0.1.

39 direct relations, in either direction. The 10 with the most references carry their first reference:
- The unconscious [the-unconscious] compensates Consciousness (ego, diurnal psyche) [consciousness] (26 references)
  CW 14, par. 184. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"
- The unconscious [the-unconscious] gives-birth-to Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 14, par. 219. Jung asserts (his own voice). Quote: "[11 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] grows-out-of The unconscious [the-unconscious] (3 references)
  CW 9i, par. 501. Jung asserts (his own voice). Quote: "[7 words, left out of this record]"
- The unconscious [the-unconscious] breaks-into Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 8, par. 138. Jung asserts (his own voice). Quote: "[17 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] arises-from The unconscious [the-unconscious] (3 references)
  CW 8, par. 668. Jung asserts (his own voice). Quote: "[10 words, left out of this record]"
- The unconscious [the-unconscious] affects Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 16, par. 126. Jung asserts (his own voice). Quote: "[23 words, left out of this record]"
- The unconscious [the-unconscious] opposes Consciousness (ego, diurnal psyche) [consciousness] (3 references)
  CW 7, par. 12. Jung asserts (his own voice). Quote: "[22 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] descends-into The unconscious [the-unconscious] (2 references)
  CW 9i, par. 40. Jung asserts (his own voice). Quote: "[11 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] suppresses The unconscious [the-unconscious] (2 references)
  CW 9i, par. 521. Jung asserts (his own voice). Quote: "[23 words, left out of this record]"
- Consciousness (ego, diurnal psyche) [consciousness] reconnects-with The unconscious [the-unconscious] (2 references)
  CW 9i, par. 620. Jung asserts (his own voice). Quote: "[24 words, left out of this record]"
Further direct relations, by name:
- Consciousness (ego, diurnal psyche) [consciousness] dissociates-from The unconscious [the-unconscious] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] collaborates-with The unconscious [the-unconscious] (2 references)
- The unconscious [the-unconscious] resembles Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] surpasses Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] is-independent-of Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] depends-on The unconscious [the-unconscious] (2 references)
- The unconscious [the-unconscious] strives-toward Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] complements Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- The unconscious [the-unconscious] disintegrates Consciousness (ego, diurnal psyche) [consciousness] (2 references)
- Consciousness (ego, diurnal psyche) [consciousness] continuous-with The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] integrates The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] is-in-the-perilous-descent-overpowered-by The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] is-a-largely-autonomous-psychic-system-for-compensating-the-biases-and-aberrations-of-the-conscious-attitude-namely-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] overwhelms Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] nourishes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] eludes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] inhibits The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] rivals Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] obtrudes-upon Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] emerges-from The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] is-matrix-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] checks Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] reborn-from The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] renewed-through The unconscious [the-unconscious] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] unites-with The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] becomes-counterpart-of Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- The unconscious [the-unconscious] joins-forces-with Consciousness (ego, diurnal psyche) [consciousness] (1 reference)
- Consciousness (ego, diurnal psyche) [consciousness] rests-on The unconscious [the-unconscious] (1 reference)
- The unconscious [the-unconscious] becomes Consciousness (ego, diurnal psyche) [consciousness] (1 reference)

60 shared concepts (a concept that has a relation with both). The 10 with the most references on their weaker side:
- The ego [the-ego]
  The unconscious [the-unconscious] lacks The ego [the-ego] (2 references), and 8 more relations
  The ego [the-ego] is-centre-of Consciousness (ego, diurnal psyche) [consciousness] (3 references), and 5 more relations
- Dream [dream]
  Dream [dream] arises-from The unconscious [the-unconscious] (6 references), and 6 more relations
  Dream [dream] compensates Consciousness (ego, diurnal psyche) [consciousness] (5 references), and 2 more relations
- Archetype (archetype-as-such) [archetype]
  The unconscious [the-unconscious] contains Archetype (archetype-as-such) [archetype] (3 references), and 5 more relations
  Consciousness (ego, diurnal psyche) [consciousness] develops-on-the-basis-of Archetype (archetype-as-such) [archetype] (1 reference), and 6 more relations
- Anima [anima]
  Anima [anima] personifies The unconscious [the-unconscious] (10 references), and 6 more relations
  Anima [anima] sends-contents-into Consciousness (ego, diurnal psyche) [consciousness] (1 reference), and 5 more relations
- The psyche [psyche]
  The unconscious [the-unconscious] is-original-form-of The psyche [psyche] (1 reference), and 3 more relations
  The psyche [psyche] exceeds Consciousness (ego, diurnal psyche) [consciousness] (4 references), and 4 more relations
- The fourth or 'inferior' function, taboo and contaminated with the unconscious, personified by the anima [inferior-function]
  The fourth or 'inferior' function, taboo and contaminated with the unconscious, personified by the anima [inferior-function] is-contaminated-with The unconscious [the-unconscious] (3 references), and 5 more relations
  Consciousness (ego, diurnal psyche) [consciousness] excludes The fourth or 'inferior' function, taboo and contaminated with the unconscious, personified by the anima [inferior-function] (3 references), and 1 more relation
- Splinter psyche / autonomous complex [splinter-psyche]
  Splinter psyche / autonomous complex [splinter-psyche] constitutes The unconscious [the-unconscious] (2 references), and 1 more relation
  Splinter psyche / autonomous complex [splinter-psyche] disturbs Consciousness (ego, diurnal psyche) [consciousness] (4 references), and 2 more relations
- The Self [the-self]
  The Self [the-self] includes The unconscious [the-unconscious] (3 references), and 4 more relations
  The Self [the-self] struggles-to-make-itself-manifest-and-threatens-to-overpower Consciousness (ego, diurnal psyche) [consciousness] (1 reference), and 3 more relations
- The collective unconscious [collective-unconscious]
  The unconscious [the-unconscious] comprises The collective unconscious [collective-unconscious] (4 references)
  The collective unconscious [collective-unconscious] disturbs Consciousness (ego, diurnal psyche) [consciousness] (2 references), and 2 more relations
- The opposites [the-opposites]
  The unconscious [the-unconscious] contains The opposites [the-opposites] (2 references), and 1 more relation
  Consciousness (ego, diurnal psyche) [consciousness] separates The opposites [the-opposites] (1 reference), and 2 more relations

Concepts named above:
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- consciousness: page https://symbolicworld.observer/concept-consciousness | permanent identifier https://w3id.org/symbolicworld/node/consciousness
- the-ego: page https://symbolicworld.observer/concept-the-ego | permanent identifier https://w3id.org/symbolicworld/node/the-ego
- dream: page https://symbolicworld.observer/concept-dream | permanent identifier https://w3id.org/symbolicworld/node/dream
- archetype: page https://symbolicworld.observer/concept-archetype | permanent identifier https://w3id.org/symbolicworld/node/archetype
- anima: page https://symbolicworld.observer/concept-anima | permanent identifier https://w3id.org/symbolicworld/node/anima
- psyche: page https://symbolicworld.observer/concept-psyche | permanent identifier https://w3id.org/symbolicworld/node/psyche
- inferior-function: page https://symbolicworld.observer/concept-inferior-function | permanent identifier https://w3id.org/symbolicworld/node/inferior-function
- splinter-psyche: page https://symbolicworld.observer/concept-splinter-psyche | permanent identifier https://w3id.org/symbolicworld/node/splinter-psyche
- the-self: page https://symbolicworld.observer/concept-the-self | permanent identifier https://w3id.org/symbolicworld/node/the-self
- collective-unconscious: page https://symbolicworld.observer/concept-collective-unconscious | permanent identifier https://w3id.org/symbolicworld/node/collective-unconscious
- the-opposites: page https://symbolicworld.observer/concept-the-opposites | permanent identifier https://w3id.org/symbolicworld/node/the-opposites

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 39. find_connections: two concepts with a few relations

Input: `{"concept_a":"anima","concept_b":"great-mother"}`
Result: isError: false, 3934 characters, 1 quotes, 3 ms

```text
Connections between Anima [anima] and Mother Archetype / Great Mother [great-mother] in release v3.0.1.

1 direct relation, in either direction, each with its first reference:
- Anima [anima] appears-alongside Mother Archetype / Great Mother [great-mother] (1 reference)
  CW 9i, par. 162. Jung asserts (his own voice). Quote: "[16 words, left out of this record]"

8 shared concepts (a concept that has a relation with both):
- Archetype (archetype-as-such) [archetype]
  Anima [anima] is-a Archetype (archetype-as-such) [archetype] (3 references), and 1 more relation
  Mother Archetype / Great Mother [great-mother] is-a Archetype (archetype-as-such) [archetype] (3 references)
- The unconscious [the-unconscious]
  Anima [anima] personifies The unconscious [the-unconscious] (10 references), and 6 more relations
  Mother Archetype / Great Mother [great-mother] means The unconscious [the-unconscious] (1 reference)
- The Mother (figure/imago) [the-mother]
  Anima [anima] appears-in The Mother (figure/imago) [the-mother] (3 references), and 3 more relations
  Mother Archetype / Great Mother [great-mother] is-projected-onto The Mother (figure/imago) [the-mother] (1 reference)
- Demeter [demeter]
  Anima [anima] is-projected-onto Demeter [demeter] (1 reference), and 1 more relation
  Demeter [demeter] exemplifies Mother Archetype / Great Mother [great-mother] (1 reference)
- The horse (three-legged and four-legged) [horse]
  Anima [anima] transforms-into The horse (three-legged and four-legged) [horse] (1 reference)
  The horse (three-legged and four-legged) [horse] is-equivalent-to Mother Archetype / Great Mother [great-mother] (2 references)
- The mother-complex [mother-complex]
  The mother-complex [mother-complex] is-mixed-with Anima [anima] (1 reference)
  Mother Archetype / Great Mother [great-mother] underlies The mother-complex [mother-complex] (1 reference)
- Mother-imago [mother-imago]
  Mother-imago [mother-imago] identified-with Anima [anima] (1 reference)
  Mother-imago [mother-imago] blends-with Mother Archetype / Great Mother [great-mother] (1 reference)
- Prima materia [prima-materia]
  Anima [anima] represents Prima materia [prima-materia] (1 reference)
  Prima materia [prima-materia] corresponds-to Mother Archetype / Great Mother [great-mother] (1 reference)

Concepts named above:
- anima: page https://symbolicworld.observer/concept-anima | permanent identifier https://w3id.org/symbolicworld/node/anima
- great-mother: page https://symbolicworld.observer/concept-great-mother | permanent identifier https://w3id.org/symbolicworld/node/great-mother
- archetype: page https://symbolicworld.observer/concept-archetype | permanent identifier https://w3id.org/symbolicworld/node/archetype
- the-unconscious: page https://symbolicworld.observer/concept-the-unconscious | permanent identifier https://w3id.org/symbolicworld/node/the-unconscious
- the-mother: page https://symbolicworld.observer/concept-the-mother | permanent identifier https://w3id.org/symbolicworld/node/the-mother
- demeter: page https://symbolicworld.observer/concept-demeter | permanent identifier https://w3id.org/symbolicworld/node/demeter
- horse: page https://symbolicworld.observer/concept-horse | permanent identifier https://w3id.org/symbolicworld/node/horse
- mother-complex: page https://symbolicworld.observer/concept-mother-complex | permanent identifier https://w3id.org/symbolicworld/node/mother-complex
- mother-imago: page https://symbolicworld.observer/concept-mother-imago | permanent identifier https://w3id.org/symbolicworld/node/mother-imago
- prima-materia: page https://symbolicworld.observer/concept-prima-materia | permanent identifier https://w3id.org/symbolicworld/node/prima-materia

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 40. find_connections: two concepts far apart

Input: `{"concept_a":"the-censor","concept_b":"shulamite"}`
Result: isError: false, 759 characters, 0 quotes, 3 ms

```text
Not in the graph: release v3.0.1 connects The censor (Freud) [the-censor] and The Shulamite [shulamite] neither directly nor through one shared concept.

No direct relation between The censor (Freud) [the-censor] and The Shulamite [shulamite].

No shared concept: no concept has a relation with both.

Concepts named above:
- the-censor: page https://symbolicworld.observer/concept-the-censor | permanent identifier https://w3id.org/symbolicworld/node/the-censor
- shulamite: page https://symbolicworld.observer/concept-shulamite | permanent identifier https://w3id.org/symbolicworld/node/shulamite

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 41. find_connections: malformed: the same concept twice

Input: `{"concept_a":"anima","concept_b":"Anima"}`
Result: isError: true, 262 characters, 0 quotes, 3 ms

```text
Input not accepted: "concept_a" and "concept_b" both name Anima [anima]. Send two different concepts.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

### 42. find_connections: an unknown concept

Input: `{"concept_a":"orgone","concept_b":"anima"}`
Result: isError: false, 258 characters, 0 quotes, 7 ms

```text
Not in the graph: no concept is named "orgone" in release v3.0.1.

No concept has a similar name.

Source: The Symbolic World, release v3.0.1 (https://symbolicworld.observer). The structure is under CC BY 4.0. The quotations remain with their rights holders.
```

## Totals

42 calls. Most quotes in one answer: 10. Longest answer: 11638 characters. Slowest call: 9 ms.
