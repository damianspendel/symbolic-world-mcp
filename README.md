# An Atlas of C. G. Jung

An Atlas of C. G. Jung is a remote MCP server. It lets an AI assistant look things up in [The Symbolic World](https://symbolicworld.observer), an open knowledge graph of C. G. Jung's Collected Works. The assistant asks what Jung relates to a concept, and the answer names the relation, the volume and paragraph, a short quotation and whose claim the passage is.

The address is:

```
https://mcp.symbolicworld.observer/mcp
```

It needs no account and no sign-in, and it only reads.

## What it serves

The connector serves release v3.1.0 of the atlas, released on 7 December 2026:

- 1,243 concepts
- 5,134 relations
- 6,882 references
- eleven volumes of the Collected Works: CW 5, 6, 7, 8, 9i, 9ii, 11, 12, 13, 14 and 16

It carries one release at a time, and a new release of the atlas brings a new deploy of the connector. Every answer names the release it comes from.

## The six tools

| Tool | What it answers |
|---|---|
| `search_concepts` | Which concepts match a word or name? |
| `get_concept` | What does Jung relate to this concept? |
| `get_references` | Where does Jung state this relation? |
| `find_by_paragraph` | What does the atlas hold for this volume and paragraph? |
| `find_connections` | How are these two concepts related? |
| `about_atlas` | What is this source and how do I cite it? |

All six only read. One call returns at most ten references with quotations.

## What to ask

- Where does Jung link the shadow to projection?
- What does the atlas hold for CW 12, paragraph 404?
- Does Jung say in his own voice that Mercurius is the dragon, or does he report it?

Each reference in an answer carries a claim type: Jung asserts it, Jung reports it as the doctrine of another tradition or author, or Jung quotes a source. For the third question, the first references the connector returns (CW 13, par. 315 and CW 12, par. 404) carry the type "Jung reports a parallel".

## Add it to your assistant

Three clients have used the connector so far: Claude, Claude Code, and the official MCP client in `scripts/check-live.ts`. The steps for ChatGPT, Cursor and VS Code follow their documentation as read on 8 December 2026. Nobody has tried them from here.

### Claude

1. Open [Customize, then Connectors](https://claude.ai/customize/connectors).
2. Select "+ Add", then "Add custom connector".
3. Enter the address and select "Continue".
4. Under "Sign-in method", keep "No sign-in".
5. Select "Add".

In a chat, the "+" button and then "Connectors" switch it on. On Team and Enterprise plans an Owner adds the connector under Organization settings, then Connectors. Each member then selects "Connect". Anthropic's steps and the plans they cover are on [its help page for custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

### Claude Code

```bash
claude mcp add --transport http symbolic-world https://mcp.symbolicworld.observer/mcp
```

The command writes to the current project. With `--scope user` the connector is there in every project. `claude mcp list` shows whether it connected. Source: [the Claude Code documentation on MCP](https://code.claude.com/docs/en/mcp).

### ChatGPT

OpenAI's help page names Business, Enterprise and Edu workspaces for custom MCP servers, on ChatGPT web only. A workspace admin may have to permit it. The steps it gives:

1. Open [Plugins](https://chatgpt.com/plugins).
2. Select the plus button, then "Add custom MCP server".
3. Enter a name, and under "Connection" the address.
4. For authentication, choose "No authentication".
5. Tick "I understand and want to continue", then select "Create as a plugin".

Install the plugin, then type `@` in a new chat and select it. Source: [OpenAI's help page on custom MCP servers](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

### Cursor

Add the entry to `.cursor/mcp.json` in a project, or to `~/.cursor/mcp.json` for every project:

```json
{
  "mcpServers": {
    "symbolic-world": {
      "url": "https://mcp.symbolicworld.observer/mcp"
    }
  }
}
```

Source: [Cursor's MCP documentation](https://cursor.com/docs/context/mcp).

### VS Code

1. Run "Chat: Open Customizations" from the Command Palette.
2. Select "MCP Servers", then "Add Server".
3. Choose "HTTP (HTTP or Server-Sent Events)" and enter the address.
4. Enter a server ID, such as `symbolicWorld`.
5. Select "Global", then "Copilot Global".

The same entry by hand, in `~/.copilot/mcp-config.json`:

```json
{
  "mcpServers": {
    "symbolicWorld": {
      "type": "http",
      "url": "https://mcp.symbolicworld.observer/mcp",
      "tools": ["*"]
    }
  }
}
```

Source: [the VS Code documentation on MCP servers](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

### Any other client

A client that takes the address of a remote MCP server can use the connector. The transport is Streamable HTTP, and the server asks for no authentication.

## What it does not do

- It covers the eleven volumes above. For any other volume it says that it holds nothing.
- It returns short quotations, 25 words at most by the atlas's rule. It holds no further text of the Collected Works.
- It answers through its six tools and runs no query that a caller writes. The site's [SPARQL service](https://symbolicworld.observer/sparql) does that.
- When a relation is missing, it says "not in the graph". That describes the atlas and settles nothing about Jung.

## Privacy and support

The connector keeps no query text and no caller addresses. The details are on the [privacy page](https://mcp.symbolicworld.observer/privacy). Help and removal requests go through the [support page](https://mcp.symbolicworld.observer/support). The [terms](https://mcp.symbolicworld.observer/terms) are short.

## Licence and citation

- The code in this repository is under the MIT licence. See [LICENSE](LICENSE).
- The structure of the graph (concepts, relations, claim typing and metadata) is under CC BY 4.0.
- The quotations from the Collected Works remain with their rights holders.

To cite the release the connector serves:

> Spendel, Damian (2026). The Symbolic World: a knowledge graph of C. G. Jung's Collected Works (v3.1.0) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.24943107

- This release: [doi:10.5281/zenodo.24943107](https://doi.org/10.5281/zenodo.24943107)
- All versions: [doi:10.5281/zenodo.21631523](https://doi.org/10.5281/zenodo.21631523)

## Where to find it

The official MCP registry lists the connector as [`io.github.damianspendel/symbolic-world-mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=symbolic-world-mcp).

## The atlas

- The site: [symbolicworld.observer](https://symbolicworld.observer)
- The method behind the atlas and its checks: [the method page](https://symbolicworld.observer/method)
- The connector's own documentation page: [mcp.symbolicworld.observer](https://mcp.symbolicworld.observer/)
