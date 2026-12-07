# Release steps

What it takes to put the connector live and to keep it on the current release of the atlas. Each step that leaves this machine needs Damian's typed word in the connector chat. Claude runs the commands.

## What is already in place

- Wrangler on this machine has a sign-in to the Cloudflare account that holds the site's Pages project `symbolic-world`, and its token may write Workers routes and certificates.
- `gh` on this machine uses the account `damianspendel`.
- `symbolicworld.observer` uses Cloudflare's name servers, and `mcp.symbolicworld.observer` has no DNS record yet.
- `wrangler.jsonc` asks for `mcp.symbolicworld.observer` as a custom domain. Cloudflare then creates the DNS record and the certificate at deploy. Nobody opens the DNS page. Source: [Cloudflare, Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## First release

One go covers the repository and the deploy. The sentence to type:

> Go: create the public repository, push, and deploy the connector.

What that go does, in order:

1. `gh repo create damianspendel/symbolic-world-mcp --public --source . --remote origin --push`. The repository becomes public with the code, the tests, the four pages and the listing drafts. It holds no quotation from the Collected Works.
2. `npm run release -- v3.0.1 --deploy`. This builds the data from the site, runs the tests, deploys the Worker with its custom domain, and waits until `npm run check:live` passes against the live address.

What it does not do: it submits nothing to any directory, it changes nothing in the atlas repository or on the site, and it creates no account.

If the site serves v3.1.0 by then, the version in step 2 becomes v3.1.0. Claude says so before it runs.

Before the go, Damian reads the four pages the deploy carries. Their sources are `content/index.md`, `content/privacy.md`, `content/terms.md` and `content/support.md`.

To undo a deploy: `npx wrangler rollback` returns to the version before, and `npx wrangler delete` removes the Worker with its domain. Both need his word.

## His trial in Claude

After the deploy Claude checks the live address with a scripted client and reports. The trial then takes these steps:

1. Open `https://claude.ai/customize/connectors`.
2. Select Add, then Add custom connector.
3. Paste `https://mcp.symbolicworld.observer/mcp` and click Continue. Keep the sign-in choice the dialog detects, which is none.
4. Click Add.

Two questions to ask in a new chat:

- Where does Jung link the shadow to projection?
- What does the atlas hold for CW 12, paragraph 404, and which of it does Jung only report?

A good answer names relations with a volume and paragraph, quotes a few words for each, and says for the second question which references Jung reports from a source and does not assert himself.

## A new release of the atlas

One command, after the site serves the new release and Zenodo lists it:

```bash
npm run release -- v3.1.0 --deploy
```

It reads the citation and the DOI of the release, rewrites `release.json`, rebuilds the data, runs the tests, deploys, checks the live address, commits `release.json` and pushes. It stops before the deploy if any step fails.

Without `--deploy` the same command prepares everything and sends nothing. Claude may run that form at any time.

The word it needs each time, with the version:

> Ship the connector for v3.1.0.

If Zenodo does not list the release yet, the command stops and asks for the DOI: `npm run release -- v3.1.0 --deploy --version-doi 10.5281/zenodo.NNNNNNNN`.

## The submissions

`docs/listing/submissions.md` has every field for the MCP registry, the Claude directory and the ChatGPT directory, and says for each what only Damian can do.
