# html-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/html-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/html-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

MCP server: strip, sanitize, and convert HTML to plain text. Backed by
`sanitize-html`, so dangerous markup (scripts, `javascript:` URLs, etc.) is
removed even in the permissive mode.

## Tools

### `to_text`

Best-effort browser-style text extraction. Block tags become newlines,
inline tags strip, scripts and styles disappear.

### `strip`

Bluntly removes every tag. Entities are decoded.

### `sanitize`

Whitelisted-tag pass.

| mode         | allowed tags                                                                |
|--------------|------------------------------------------------------------------------------|
| `permissive` | article markup — headings, lists, tables, images, links (http/https/mailto) |
| `strict`     | inline only — `b`, `i`, `em`, `strong`, `p`, `br`, `code`                    |

## Configure

```json
{ "mcpServers": { "html": { "command": "npx", "args": ["-y", "@mukundakatta/html-mcp"] } } }
```

## License

MIT.
