// Renders the documentation, privacy, terms and support pages from Markdown at build time.
// The Worker serves the result and never loads the Markdown renderer.

import { marked } from "marked";
import {
  CONNECTOR_NAME,
  CONNECTOR_URL,
  CONTACT,
  DATASET_URL,
  METHOD_PAGE,
  SITE,
  SOURCE_REPOSITORY,
} from "../site";
import type { Manifest } from "../types";

export interface Pages {
  index: string;
  privacy: string;
  terms: string;
  support: string;
  /** The icon as SVG text: the circumpunct of the atlas site. Passed through unchanged. */
  favicon: string;
}

export type PageName = "index" | "privacy" | "terms" | "support";

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const STYLE = `
:root { color-scheme: light dark; --fg: #1c1b19; --bg: #fbfaf7; --muted: #5f5b53; --line: #d9d5cc; --link: #7a3b12; }
@media (prefers-color-scheme: dark) { :root { --fg: #ebe7df; --bg: #171614; --muted: #a39e93; --line: #3a3833; --link: #e0a674; } }
body { margin: 0; background: var(--bg); color: var(--fg); font: 17px/1.6 Georgia, "Iowan Old Style", serif; }
main { max-width: 42rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
h1 { font-size: 1.9rem; line-height: 1.2; margin: 0 0 1.2rem; }
h2 { font-size: 1.2rem; margin: 2.2rem 0 0.6rem; }
a { color: var(--link); }
code, pre { font: 0.9em/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
pre { padding: 0.8rem 1rem; border: 1px solid var(--line); border-radius: 4px; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 0.95em; }
th, td { text-align: left; padding: 0.35rem 0.6rem 0.35rem 0; border-bottom: 1px solid var(--line); vertical-align: top; }
blockquote { margin: 1rem 0; padding-left: 1rem; border-left: 3px solid var(--line); color: var(--muted); }
footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--line); color: var(--muted); font-size: 0.9em; }
`;

function page(markdown: string, values: Record<string, string>): string {
  const filled = markdown.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`The page uses {{${key}}}, and the build has no value for it.`);
    return escapeHtml(value);
  });
  const title = /^# (.+)$/m.exec(filled)?.[1] ?? CONNECTOR_NAME;
  const body = marked.parse(filled, { async: false, gfm: true });
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    `<title>${title === CONNECTOR_NAME ? title : `${title} · ${CONNECTOR_NAME}`}</title>`,
    `<style>${STYLE}</style>`,
    "</head>",
    "<body>",
    "<main>",
    body,
    `<footer><a href="/">${CONNECTOR_NAME}</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/support">Support</a> · <a href="${SITE}">The Symbolic World</a></footer>`,
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

export function renderPages(sources: Pages, manifest: Manifest): Pages {
  const volumes = manifest.volumes.map((v) => v.volume);
  const values: Record<string, string> = {
    site: SITE,
    method: METHOD_PAGE,
    dataset: DATASET_URL,
    connector_url: CONNECTOR_URL,
    repository: SOURCE_REPOSITORY,
    contact: CONTACT,
    release: manifest.release,
    concepts: String(manifest.counts.concepts),
    relations: String(manifest.counts.relations),
    references: String(manifest.counts.references),
    volume_count: String(volumes.length),
    volumes: volumes.join(", "),
    citation: manifest.citation,
    version_doi: manifest.version_doi,
    concept_doi: manifest.concept_doi,
  };
  return {
    index: page(sources.index, values),
    privacy: page(sources.privacy, values),
    terms: page(sources.terms, values),
    support: page(sources.support, values),
    favicon: sources.favicon,
  };
}
