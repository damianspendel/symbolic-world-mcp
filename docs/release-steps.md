# Release steps

What it takes to put the connector live and to keep it on the current release of the atlas. Each step that leaves this machine needs Damian's typed word in the connector chat. Claude runs the commands.

## What is already in place

- Wrangler on this machine has a sign-in to the Cloudflare account that holds the site's Pages project `symbolic-world`, and its token may write Workers routes and certificates.
- `gh` on this machine uses the account `damianspendel`.
- `symbolicworld.observer` uses Cloudflare's name servers. `mcp.symbolicworld.observer` has had its DNS record since the first deploy on 7 December 2026.
- `wrangler.jsonc` asks for `mcp.symbolicworld.observer` as a custom domain. Cloudflare then creates the DNS record and the certificate at deploy. Nobody opens the DNS page. Source: [Cloudflare, Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## First release

One go covers the repository and the deploy. The sentence to type:

> Go: create the public repository, push, and deploy the connector.

What that go does, in order:

1. `gh repo create damianspendel/symbolic-world-mcp --public --source . --remote origin --push`. The repository becomes public with the code, the tests, the four pages and the listing drafts. It holds no quotation from the Collected Works.
2. `npm run release -- v3.1.0 --deploy`. This builds the data from the site, runs the tests, deploys the Worker with its custom domain, and waits until `npm run check:live` passes against the live address.

What it does not do: it submits nothing to any directory, it changes nothing in the atlas repository or on the site, and it creates no account.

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

## Bot Fight Mode stays off for this zone

Cloudflare's Bot Fight Mode must stay off for the zone `symbolicworld.observer`, or the connector stops answering.

With the mode on, Cloudflare answered every request from a data centre with 403, the header `cf-mitigated: challenge` and a page with the title `Just a moment...`. Only the icon came through. The Worker never saw those requests. An MCP client cannot solve such a challenge, and Claude and ChatGPT call the connector from data centres. Cloudflare says that no rule can exempt one hostname from the mode: [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/).

What happened on 7 December 2026: the first deploy went live with release v3.1.0, and the registry workflow stopped at its live check twice. Damian switched the mode off. The third run passed all 25 checks from GitHub's runner and published `io.github.damianspendel/symbolic-world-mcp` 0.1.0 to the MCP registry.

The switch is in the Cloudflare dashboard under Security, Settings, Bot traffic. It covers the whole zone, the atlas site included, and it is Damian's setting. Security, Analytics, Events shows which service issued a challenge.

To test from a data-centre address, run `gh workflow run publish-registry.yml -f check_only=true`. It runs the live check on GitHub's runner and publishes nothing. A failed page check prints the `cf-mitigated` header and the page title.

Two smaller findings from the first deploy:

- A name that did not exist before the deploy can stay "not found" in a local DNS cache for 30 minutes. `npm run check:live -- --resolver 1.1.1.1` asks a public DNS server instead.
- The connector also answers over plain `http://`. The zone does not redirect to HTTPS.
