// Worker entry. Serves the MCP endpoint at /mcp, the documentation page at /
// and the privacy page at /privacy. Everything is read-only and nothing is logged.

import { localhostAllowedHostnames } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import type { Pages } from "./build/pages";
import { loadManifest } from "./result";
import { createServer } from "./server";
import { CONNECTOR_HOST } from "./site";
import { AssetStore, type Store } from "./store";

interface Env {
  ASSETS: Fetcher;
}

const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=300",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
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

async function servePage(request: Request, store: Store, name: keyof Pages): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return plain(405, "This page only answers GET and HEAD.", { allow: "GET, HEAD" });
  }
  const pages = await store.get<Pages>("pages.json");
  if (!pages) return plain(503, "The connector's data files are missing.");
  return new Response(request.method === "HEAD" ? null : pages[name], { headers: PAGE_HEADERS });
}

export async function handleRequest(request: Request, store: Store, ctx: ExecutionContext): Promise<Response> {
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
  if (pathname === "/privacy" || pathname === "/privacy/") return servePage(request, store, "privacy");
  return plain(404, "Not found. The connector is at /mcp, its documentation at / and its privacy statement at /privacy.");
}

export default {
  fetch(request, env, ctx): Promise<Response> {
    return handleRequest(request, new AssetStore(env.ASSETS), ctx);
  },
} satisfies ExportedHandler<Env>;
