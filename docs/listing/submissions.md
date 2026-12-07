# The three submissions, field by field

Each section lists what is ready and what only Damian can do. Nothing here has gone to any directory. All three need the connector live at `https://mcp.symbolicworld.observer/mcp` first.

## 1. MCP registry

Ready:

- `server.json` in this folder. It passes the registry's schema of 11 December 2025.
- `.github/workflows/publish-registry.yml`. It checks the live connector, then signs in with GitHub OIDC and publishes. It runs only when started by hand, and it needs no secret and no tool on this machine.

Only Damian: one line in the connector chat, "publish to the MCP registry". Claude then runs `gh workflow run publish-registry.yml`, reads the result and checks the registry's entry.

Notes:

- The name is `io.github.damianspendel/symbolic-world-mcp`. The registry accepts it from this repository without further proof. A name on his own domain, `observer.symbolicworld/atlas`, would need a signing key and a DNS record.
- The registry is in preview and says it may reset its data.
- `version` follows the connector's own version in `package.json`, now 0.1.0. A test keeps the two equal.

## 2. Claude connectors directory

The form is at `claude.ai/directory/manage`. It has ten steps. Damian signs in and pastes.

| Step | Field | Text to paste |
|---|---|---|
| 1. Connection | Server address | `https://mcp.symbolicworld.observer/mcp` |
| 2. Tools | none | The form reads the six tools from the server. All six declare that they only read. |
| 3. Listing | Name | An Atlas of C. G. Jung |
| | One-liner | the text of `one-liner.txt` (168 characters, limit 200) |
| | Description | the text of `description.txt` (1,910 characters, limit 2,000) |
| | Categories | Education and research are the fit. The form has its own list. |
| | Documentation address | `https://mcp.symbolicworld.observer/` |
| | Privacy policy address | `https://mcp.symbolicworld.observer/privacy` |
| | Support contact | `damian.spendel@gmail.com` |
| | Icon | `icon.png` in this folder (512 by 512), the circumpunct of the atlas site |
| | Address of the listing page | `atlas-of-c-g-jung` |
| 4. Use cases | Primary use cases | the six in `use-cases.md` |
| | What users need | Nothing. No account, no sign-in, no setup. |
| | Reads or writes | Reads only |
| 5. Company | Name and website | Damian Spendel, `https://symbolicworld.observer` |
| | Primary contact | `damian.spendel@gmail.com` |
| 6. Authentication | Requirement | No sign-in |
| 7. Data handling | Whose API | His own. No partner and no third party. |
| | Health data, sponsored content | Neither |
| 8. Test and launch | Every tool run | Yes: through the MCP Inspector (`docs/local-run.md`) and in his own Claude |
| 9. Compliance | Seven acknowledgments | his to read and tick |
| 10. Review and submit | none | his to send |

Only Damian:

- the sign-in, the seven acknowledgments and the directory terms
- the choice of categories from the form's list
- a yes to the support address and the address of the listing page. That address is permanent once the listing is public.

After submission Anthropic scans the entry and lists it as a community connector. Its guide names no waiting time.

## 3. ChatGPT directory

OpenAI changed the process in 2026. The directory now takes a plugin: a ZIP with a manifest, uploaded in the Plugins page of the OpenAI platform. The pages read on 7 December 2026 are `developers.openai.com/apps-sdk/deploy/submission` and `developers.openai.com/apps-sdk/app-submission-guidelines`.

Ready:

- `chatgpt/plugin.json`, the manifest. It holds the name, the subtitle "Jung's concepts, with sources" (29 characters, limit 30), the description, three starter prompts, the four addresses the review requires, five positive and three negative test cases, and the release notes. It passes the Agent Plugins schema.
- `chatgpt/mcp.json`, which names the connector's address.
- `chatgpt/assets/icon.svg`, the same circumpunct.
- `npm run chatgpt:zip` builds the ZIP at `build/atlas-of-c-g-jung.zip`.
- The connector serves a terms page at `/terms` and a support page at `/support`, because the review requires both addresses.
- The connector can answer OpenAI's domain check at `/.well-known/openai-apps-challenge`. It needs the token the portal shows.

Only Damian:

1. An OpenAI platform organisation with individual verification done. This is an identity check under his name.
2. Upload the ZIP in the Plugins page and pick the category. The manifest says Education. The portal has its own list.
3. Copy the domain-check token from the portal into the connector chat. Claude puts it into `wrangler.jsonc` as `OPENAI_APPS_CHALLENGE` and deploys on his word.
4. Record a short video of the five positive test cases in ChatGPT and give its address. The review requires it.
5. Tick the policy attestations, send for review, and publish once approved.

Points to weigh before he starts:

- OpenAI's guidelines say to use only content one owns or has permission to use. The connector returns short quotations from the Collected Works and says they remain with their rights holders. Whether that satisfies the reviewers is open.
- The terms page is a new legal text under his name. He reads it before the deploy that carries it.
- The guidelines bar pricing words in the listing. The description says "no account and no sign-in" and does not use the word "free".

## Points that hold for all three

- The description gives the size of the graph as "more than 1,200 concepts" and "more than 5,000 relations" and names the eleven volumes. A new release of the atlas can change both. The release command prints a reminder.
- The icon is the circumpunct Damian chose for the atlas site, taken unchanged from `web/public/` at tag v3.1.0 of the public atlas repository. The connector's pages serve the same file at `/favicon.svg`.
