// Worker entry. Serves the MCP endpoint at /mcp, four pages (the documentation
// at /, and /privacy, /terms and /support) and their icon. Everything is
// read-only and nothing is logged.

import { localhostAllowedHostnames } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import type { PageName, Pages } from "./build/pages";
import { loadManifest } from "./result";
import { createServer } from "./server";
import { CONNECTOR_HOST } from "./site";
import { AssetStore, type Store } from "./store";

interface Env {
  ASSETS: Fetcher;
  /** The token a directory's portal shows for its domain check. Public by nature. */
  OPENAI_APPS_CHALLENGE?: string;
}

export interface Settings {
  openaiAppsChallenge?: string;
}

/** Where the ChatGPT directory looks for its domain-verification token. */
const OPENAI_CHALLENGE_PATH = "/.well-known/openai-apps-challenge";

const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=300",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

function plain(status: number, text: string, headers: Record<string, string> = {}): Response {
  return new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", ...headers } });
}

/**
 * The data is public and the endpoint has no sign-in, so any web page may call
 * it. An Origin header still has to be a real web origin: "null" and other
 * schemes are refused.
 */
function isWebOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname !== "";
  } catch {
    return false;
  }
}

async function servePage(request: Request, store: Store, name: PageName): Promise<Response> {
  if (!isRead(request)) return plain(405, "This page only answers GET and HEAD.", { allow: "GET, HEAD" });
  const pages = await store.get<Pages>("pages.json");
  if (!pages) return plain(503, "The connector's data files are missing.");
  return new Response(request.method === "HEAD" ? null : pages[name], { headers: PAGE_HEADERS });
}

function isRead(request: Request): boolean {
  return request.method === "GET" || request.method === "HEAD";
}

export async function handleRequest(
  request: Request,
  store: Store,
  ctx: ExecutionContext,
  settings: Settings = {},
): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (pathname === "/mcp") {
    const origin = request.headers.get("origin");
    if (origin !== null && !isWebOrigin(origin)) {
      return plain(403, "The Origin header is not a web origin.");
    }
    const handler = createMcpHandler(async () => createServer(store, await loadManifest(store)), {
      route: "/mcp",
      allowedHostnames: [CONNECTOR_HOST, ...localhostAllowedHostnames()],
      // Checked above. See isWebOrigin.
      allowedOriginHostnames: "*",
    });
    return handler(request, undefined, ctx);
  }

  if (pathname === "/") return servePage(request, store, "index");
  for (const name of ["privacy", "terms", "support"] as const) {
    if (pathname === `/${name}` || pathname === `/${name}/`) return servePage(request, store, name);
  }

  if (pathname === "/favicon.svg") {
    if (!isRead(request)) return plain(405, "This address only answers GET and HEAD.", { allow: "GET, HEAD" });
    const pages = await store.get<Pages>("pages.json");
    if (!pages) return plain(503, "The connector's data files are missing.");
    return new Response(request.method === "HEAD" ? null : pages.favicon, {
      headers: {
        "content-type": "image/svg+xml",
        "cache-control": "public, max-age=86400",
        "content-security-policy": "default-src 'none'",
        "x-content-type-options": "nosniff",
      },
    });
  }

  if (pathname === OPENAI_CHALLENGE_PATH) {
    const token = settings.openaiAppsChallenge?.trim();
    if (!token) return plain(404, "No domain challenge is set.");
    if (!isRead(request)) return plain(405, "This address only answers GET and HEAD.", { allow: "GET, HEAD" });
    // The directory wants the exact token and nothing else.
    return plain(200, request.method === "HEAD" ? "" : token, { "cache-control": "no-store" });
  }

  return plain(404, "Not found. The connector is at /mcp and its documentation at /.");
}

export default {
  fetch(request, env, ctx): Promise<Response> {
    return handleRequest(request, new AssetStore(env.ASSETS), ctx, { openaiAppsChallenge: env.OPENAI_APPS_CHALLENGE });
  },
} satisfies ExportedHandler<Env>;
