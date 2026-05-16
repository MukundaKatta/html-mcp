#!/usr/bin/env node
/**
 * html MCP server. Three tools: `to_text`, `strip`, `sanitize`.
 *
 * Backed by `sanitize-html`. `to_text` extracts visible plain text. `strip`
 * removes all tags. `sanitize` whitelists a configurable set of tags and
 * attributes — the model can ask for permissive (article-style) or
 * paranoid (text-only) output.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import sanitizeHtml from 'sanitize-html';

const VERSION = '0.1.0';

/** Strip every tag and decode entities. Preserves whitespace structure. */
export function strip(html: string): string {
  const tagless = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
  // sanitize-html escapes entities back; decode common ones plus numeric forms.
  return tagless
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

/**
 * Extract plain text similar to what a browser would render. Block-level
 * tags become newlines; inline tags are stripped.
 */
export function toText(html: string): string {
  const blockify = (h: string): string =>
    h
      .replace(/<(p|div|li|h[1-6]|br|tr|article|section)[^>]*>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|tr|article|section)>/gi, '\n');
  return strip(blockify(html))
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export type SanitizeMode = 'permissive' | 'strict';

const PERMISSIVE_TAGS = [
  'a', 'b', 'i', 'em', 'strong', 'u', 'p', 'br', 'span', 'div',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'blockquote', 'code', 'pre', 'hr',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'img', 'figure', 'figcaption',
];
const STRICT_TAGS = ['b', 'i', 'em', 'strong', 'p', 'br', 'code'];

export function sanitize(html: string, mode: SanitizeMode = 'permissive'): string {
  if (mode === 'strict') {
    return sanitizeHtml(html, {
      allowedTags: STRICT_TAGS,
      allowedAttributes: {},
    });
  }
  return sanitizeHtml(html, {
    allowedTags: PERMISSIVE_TAGS,
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title'] },
    allowedSchemes: ['http', 'https', 'mailto'],
  });
}

const server = new Server({ name: 'html', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'to_text',
    description: 'Convert HTML to plain text. Block tags become newlines; inline tags are stripped.',
    inputSchema: { type: 'object', properties: { html: { type: 'string' } }, required: ['html'] },
  },
  {
    name: 'strip',
    description: 'Remove every HTML tag. Entities are decoded.',
    inputSchema: { type: 'object', properties: { html: { type: 'string' } }, required: ['html'] },
  },
  {
    name: 'sanitize',
    description:
      'Sanitize HTML to a whitelist of tags. mode=permissive (default) keeps article-style markup; strict keeps minimal inline tags only.',
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string' },
        mode: { type: 'string', enum: ['permissive', 'strict'], default: 'permissive' },
      },
      required: ['html'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name === 'to_text') {
      const a = args as unknown as { html: string };
      return textResult(toText(a.html));
    }
    if (name === 'strip') {
      const a = args as unknown as { html: string };
      return textResult(strip(a.html));
    }
    if (name === 'sanitize') {
      const a = args as unknown as { html: string; mode?: SanitizeMode };
      return textResult(sanitize(a.html, a.mode ?? 'permissive'));
    }
    return errorResult('unknown tool: ' + name);
  } catch (err) {
    return errorResult('html tool failed: ' + (err as Error).message);
  }
});

function textResult(text: string) {
  return { content: [{ type: 'text', text }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`html MCP server v${VERSION} ready on stdio\n`);
}
