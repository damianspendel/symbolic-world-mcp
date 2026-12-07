// Addresses and names that appear in answers and pages.

export const ATLAS_NAME = "The Symbolic World";
export const CONNECTOR_NAME = "An Atlas of C. G. Jung";
export const SITE = "https://symbolicworld.observer";
export const NODE_BASE = "https://w3id.org/symbolicworld/node/";
export const CONCEPT_PAGE_BASE = `${SITE}/concept-`;
export const METHOD_PAGE = `${SITE}/method`;
export const DATASET_URL = `${SITE}/graph.json`;
export const SPARQL_PAGE = `${SITE}/sparql`;
export const CONNECTOR_HOST = "mcp.symbolicworld.observer";
export const CONNECTOR_URL = `https://${CONNECTOR_HOST}/mcp`;
export const SOURCE_REPOSITORY = "https://github.com/damianspendel/symbolic-world-mcp";
/** The address the site's llms.txt gives for removal requests. */
export const CONTACT = "damian.spendel@gmail.com";

export const conceptPage = (id: string): string => `${CONCEPT_PAGE_BASE}${id}`;
export const permanentId = (id: string): string => `${NODE_BASE}${id}`;
