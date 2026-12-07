// The MCP server: six read-only tools over the data files.

import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { type ToolResult } from "./result";
import { ATLAS_NAME, CONNECTOR_NAME, SITE } from "./site";
import type { Store } from "./store";
import { aboutAtlas } from "./tools/about-atlas";
import { findByParagraph } from "./tools/find-by-paragraph";
import { findConnections } from "./tools/find-connections";
import { getConcept } from "./tools/get-concept";
import { getReferences } from "./tools/get-references";
import { QUERY_MAX_LENGTH, SEARCH_DEFAULT, SEARCH_MAX, searchConcepts } from "./tools/search-concepts";
import type { Manifest } from "./types";
import { PAGE_SIZE } from "./types";

export const SERVER_VERSION = "0.1.0";

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

function toContent(result: ToolResult) {
  return {
    content: [{ type: "text" as const, text: result.text }],
    isError: result.status === "invalid_input",
  };
}

/** Runs a tool. A failure to read the data files becomes an error the caller can act on. */
async function run(work: () => Promise<ToolResult>) {
  try {
    return toContent(await work());
  } catch {
    return {
      content: [
        {
          type: "text" as const,
          text:
            `The connector could not read its data files for this call, so it has no answer. ` +
            `The fault is on the connector's side and the same call may work on a second try. ` +
            `The atlas itself is at ${SITE}.`,
        },
      ],
      isError: true,
    };
  }
}

const conceptInput = (role: string) =>
  z
    .string()
    .describe(
      `${role}: a concept identifier such as "the-shadow", or its label or an alternative name such as "shadow". search_concepts lists identifiers.`,
    );

const pageInput = (what: string) =>
  z.number().int().min(1).optional().describe(`Page of ${what}, ${PAGE_SIZE} per page. Starts at 1, which is the default.`);

export function createServer(store: Store, manifest: Manifest): McpServer {
  const server = new McpServer(
    { name: "symbolic-world", title: CONNECTOR_NAME, version: SERVER_VERSION, websiteUrl: SITE },
    {
      instructions:
        `Read-only access to ${ATLAS_NAME}, a knowledge graph of C. G. Jung's Collected Works, release ${manifest.release}. ` +
        `Each relation between two concepts cites a volume and paragraph with a short quotation and a claim type that says whose claim the passage is.`,
    },
  );
  const types = Object.keys(manifest.types) as [string, ...string[]];
  const volumes = manifest.volumes.map((v) => v.volume).join(", ");

  server.registerTool(
    "search_concepts",
    {
      title: "Search concepts",
      description:
        `Searches the concepts of ${ATLAS_NAME}, a knowledge graph of C. G. Jung's Collected Works, by identifier, label, alternative name or Latin name. ` +
        `Returns up to ${SEARCH_MAX} matching concepts, each with its identifier, type, number of relations, page address and permanent identifier. ` +
        `Useful for finding the identifier of a concept (the shadow is "the-shadow") before looking up its relations, and for seeing which concepts the atlas has on a theme.`,
      inputSchema: z.object({
        query: z
          .string()
          .min(1)
          .max(QUERY_MAX_LENGTH)
          .describe('A word or name to look for, such as "shadow", "coniunctio" or "Mercurius".'),
        type: z.enum(types).optional().describe("Limits the search to one concept type."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(SEARCH_MAX)
          .optional()
          .describe(`How many concepts to return, from 1 to ${SEARCH_MAX}. The default is ${SEARCH_DEFAULT}.`),
      }),
      annotations: { title: "Search concepts", ...READ_ONLY },
    },
    (args) => run(() => searchConcepts(store, args)),
  );

  server.registerTool(
    "get_concept",
    {
      title: "Get a concept and its relations",
      description:
        `Returns one concept of ${ATLAS_NAME} with its relations to other concepts, grouped by relation family. ` +
        `Each relation comes with its first reference: the volume and paragraph of the Collected Works, the claim type and a short quotation. ` +
        `One call returns ${PAGE_SIZE} relations, with further pages and an optional filter by relation family. ` +
        `Useful for the question of what Jung relates to a concept. An unknown name gets a "not in the graph" answer with the nearest concepts.`,
      inputSchema: z.object({
        concept: conceptInput("The concept"),
        family: z
          .string()
          .optional()
          .describe(
            'Limits the relations to one relation family, such as "symbolization" or "opposition". "none" selects the relations without a family. The answer lists the families the concept has.',
          ),
        page: pageInput("relations"),
      }),
      annotations: { title: "Get a concept and its relations", ...READ_ONLY },
    },
    (args) => run(() => getConcept(store, args)),
  );

  server.registerTool(
    "get_references",
    {
      title: "Get the references for a relation",
      description:
        `Returns the references for one relation between two concepts in ${ATLAS_NAME}. ` +
        `Each reference gives the volume and paragraph of the Collected Works, the claim type (Jung's own assertion, a parallel he reports, or a source he quotes), the source where the reference names one, the quotation, the confidence and the cross-vendor check. ` +
        `One call returns up to ${PAGE_SIZE} references. ` +
        `Useful for the question of where Jung states a relation. Subject, relation and object name the relation, as get_concept and find_connections list them. ` +
        `A relation the graph lacks gets a "not in the graph" answer with the relations that do exist between the two concepts.`,
      inputSchema: z.object({
        subject: conceptInput("The concept the relation starts from"),
        relation: z
          .string()
          .min(1)
          .describe('The relation name as the graph writes it, such as "symbolizes" or "compensates".'),
        object: conceptInput("The concept the relation points to"),
        page: pageInput("references"),
      }),
      annotations: { title: "Get the references for a relation", ...READ_ONLY },
    },
    (args) => run(() => getReferences(store, args)),
  );

  server.registerTool(
    "find_by_paragraph",
    {
      title: "Find relations by volume and paragraph",
      description:
        `Returns what ${ATLAS_NAME} holds for one paragraph of C. G. Jung's Collected Works: the relations that cite it, each with the quotation, the claim type, the confidence and the cross-vendor check. ` +
        `This release covers CW ${volumes}. For a volume outside the release the answer says so, and for a paragraph that nothing cites it names the nearest cited paragraphs. ` +
        `Useful for checking a citation and for seeing what the atlas draws from a passage.`,
      inputSchema: z.object({
        volume: z
          .string()
          .min(1)
          .describe('The volume of the Collected Works, such as "14" or "CW 9ii". Volume 9 has two parts, "9i" and "9ii".'),
        paragraph: z.number().int().min(1).describe("The paragraph number within the volume, such as 74."),
        page: pageInput("references"),
      }),
      annotations: { title: "Find relations by volume and paragraph", ...READ_ONLY },
    },
    (args) => run(() => findByParagraph(store, args)),
  );

  server.registerTool(
    "find_connections",
    {
      title: "Find connections between two concepts",
      description:
        `Returns the relations between two concepts in ${ATLAS_NAME}: the direct relations in both directions, up to ${PAGE_SIZE} of them with their first reference and quotation, ` +
        `and up to 10 shared concepts, which are concepts that have a relation with both. ` +
        `Useful for the question of how Jung connects two concepts, such as the shadow and projection. ` +
        `When the graph holds no relation and no shared concept, the answer says so.`,
      inputSchema: z.object({
        concept_a: conceptInput("The first concept"),
        concept_b: conceptInput("The second concept"),
      }),
      annotations: { title: "Find connections between two concepts", ...READ_ONLY },
    },
    (args) => run(() => findConnections(store, args)),
  );

  server.registerTool(
    "about_atlas",
    {
      title: "About the atlas",
      description:
        `Returns what ${ATLAS_NAME} is and how to cite it: the release, the number of concepts, relations and references, the volumes of the Collected Works it covers, the claim types, the checks each reference passed, the licence, the DOIs and the citation line. ` +
        `Useful for citing the source and for judging what it covers.`,
      inputSchema: z.object({}),
      annotations: { title: "About the atlas", ...READ_ONLY },
    },
    () => run(() => aboutAtlas(store)),
  );

  return server;
}
