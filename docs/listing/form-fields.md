# The other fields of each listing

The name, the one-liner, the description and the use cases have their own files in this folder. This file holds the short fields and the open points. Nothing here has gone to any directory.

## Claude connectors directory

The form is at `claude.ai/directory/manage`. Damian fills it in under his own account.

| Field | Draft |
|---|---|
| Server address | `https://mcp.symbolicworld.observer/mcp` |
| Name | An Atlas of C. G. Jung (22 characters, limit 100) |
| One-liner | `one-liner.txt` (limit 200) |
| Description | `description.txt` (limit 2,000) |
| Documentation address | `https://mcp.symbolicworld.observer/` |
| Privacy policy address | `https://mcp.symbolicworld.observer/privacy` |
| Support contact | `damian.spendel@gmail.com`, the address the site's `llms.txt` gives for removal requests |
| Address of the listing page (slug) | `atlas-of-c-g-jung` |
| Categories | one to five from the form's own list. Education and research are the fit. |
| Reads or writes | reads only |
| Sign-in | none |
| Test account for the reviewers | none needed |
| Icon | not made yet |

Open points for Damian:

- The slug is permanent once the listing is public. `atlas-of-c-g-jung` follows the name. `symbolic-world` would follow the site.
- The support contact is Claude's reading of his "all ok" on the design. He confirms the address before it goes on a public listing.
- The form's category list is not in Anthropic's public guide, so the two words above are a guess at its wording.
- The description gives the size of the graph as "more than 1,200 concepts" and "more than 5,000 relations", and it names the eleven volumes. A new release of the atlas can change both, so the description gets a look at each release update.
- The icon has to come from Damian or from the site's existing artwork.

## MCP registry

`server.json` in this folder is the whole entry. It passes the registry's schema of 11 December 2025.

- The name `io.github.damianspendel/symbolic-world-mcp` needs only a GitHub sign-in to publish. The registry advises a name on the publisher's own domain when the server runs there. That would be `observer.symbolicworld/atlas`, and it needs a DNS record on `symbolicworld.observer` and a signing key. The draft takes the GitHub name because it has fewer steps.
- The registry limits its description to 100 characters. The draft has 96.
- `version` follows the connector's own version in `package.json`, now 0.1.0. It is not the release of the atlas.

## ChatGPT directory

No draft yet. The design leaves the reading of OpenAI's current submission pages as the first task of that step, and that reading has not happened.
