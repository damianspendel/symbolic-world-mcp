# An Atlas of C. G. Jung

This connector lets an AI assistant look things up in [The Symbolic World]({{site}}), an open knowledge graph of C. G. Jung's Collected Works. The assistant asks the atlas what Jung relates to a concept. It answers with the relation, the volume and paragraph, a short quotation and a link to the concept's page.

The connector serves release {{release}} of the atlas: {{concepts}} concepts, {{relations}} relations and {{references}} references from {{volume_count}} volumes of the Collected Works (CW {{volumes}}).

## Add it to your assistant

The address is:

```
{{connector_url}}
```

It needs no account and no sign-in, and it only reads.

- **Claude.** Open [Customize, then Connectors](https://claude.ai/customize/connectors), add a custom connector and enter the address. On Team and Enterprise plans an Owner adds it for the organisation. Anthropic describes the steps under [Add a connector by URL](https://claude.com/docs/connectors/custom/add-unlisted).
- **Other assistants.** Any assistant that accepts the address of a remote MCP server can use it. The transport is Streamable HTTP.

## What to ask

- Where does Jung link the shadow to projection?
- What does the atlas hold for CW 9ii, paragraph 74?
- How are the anima and the mother archetype related?
- Which concepts does Jung set against consciousness?
- How do I cite the atlas?

## What an answer contains

Each relation the assistant gets from the atlas comes with:

- the two concepts and the relation between them
- the volume and paragraph of the Collected Works, written as CW 14, par. 10
- a short quotation as the site shows it, 25 words at most by the atlas's rule
- the claim type, which says whose claim the passage is
- the confidence of the reference and the result of its cross-vendor check
- the address of the concept's page on the site and its permanent identifier

The claim type matters. Jung often reports what alchemists, theologians or other authors held, and he quotes them at length. The atlas marks every reference as one of three kinds:

- **Jung asserts.** Jung states it in his own voice.
- **Jung reports a parallel.** Jung reports it as the doctrine of another tradition or author.
- **Jung quotes a source.** The passage rests on a source that Jung quotes.

The connector puts the claim type in front of every quotation, so a reported passage does not pass as Jung's own claim.

Every answer names the release it comes from.

## The six tools

| Tool | What it answers |
|---|---|
| `search_concepts` | Which concepts match a word or name? |
| `get_concept` | What does Jung relate to this concept? |
| `get_references` | Where does Jung state this relation? |
| `find_by_paragraph` | What does the atlas hold for this volume and paragraph? |
| `find_connections` | How are these two concepts related? |
| `about_atlas` | What is this source and how do I cite it? |

One call returns at most ten references with quotations.

## Limits

- The release covers CW {{volumes}}. For the other volumes the connector says that it holds nothing.
- The atlas maps what its method found. When a relation is missing, the connector says "not in the graph". That describes the atlas and settles nothing about Jung.
- The quotations come from the English edition of the Collected Works.
- A machine checks every quotation against the source paragraph, and each reference records a cross-check by a model from another vendor. Neither replaces scholarly review. The [method page]({{method}}) says what the checks cover and what they leave out.

## Licence and citation

The structure, relations, claim typing and metadata of the atlas are under CC BY 4.0. That licence does not cover the quotations from the Collected Works. They remain with their rights holders.

To cite this release:

> {{citation}}

- This release: [doi:{{version_doi}}](https://doi.org/{{version_doi}})
- All versions: [doi:{{concept_doi}}](https://doi.org/{{concept_doi}})

## Removal requests and support

To ask for the removal of a quotation, or for help with the connector, write to [{{contact}}](mailto:{{contact}}). When the site removes or corrects a quotation, the connector follows in the same step.

## Privacy and source

The connector keeps no record of what anyone asks. The [privacy page](/privacy) has the details. The code is at [{{repository}}]({{repository}}) under the MIT licence.
