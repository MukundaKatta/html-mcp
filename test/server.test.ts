import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { toText, strip, sanitize } from '../src/server.js';

test('strip removes all tags', () => {
  assert.equal(strip('<p>hello <b>world</b></p>'), 'hello world');
});

test('strip decodes entities', () => {
  assert.equal(strip('<p>5 &lt; 10 &amp; truth</p>'), '5 < 10 & truth');
});

test('to_text inserts newlines at block boundaries', () => {
  const t = toText('<h1>Title</h1><p>One.</p><p>Two.</p>');
  assert.match(t, /Title/);
  assert.match(t, /One\./);
  assert.match(t, /Two\./);
  assert.ok(t.split('\n').length >= 3);
});

test('to_text strips scripts and styles', () => {
  const t = toText('<style>.x{}</style><script>alert(1)</script><p>visible</p>');
  assert.equal(t.includes('alert'), false);
  assert.equal(t.includes('.x{}'), false);
  assert.match(t, /visible/);
});

test('sanitize permissive keeps article-style tags', () => {
  const out = sanitize('<p>hi <a href="https://x.com">link</a></p><script>nope</script>');
  assert.match(out, /<p>/);
  assert.match(out, /<a href="https:\/\/x\.com">/);
  assert.equal(out.includes('<script>'), false);
});

test('sanitize strict drops most tags', () => {
  const out = sanitize('<div>hi <b>bold</b></div>', 'strict');
  assert.equal(out.includes('<div>'), false);
  assert.match(out, /<b>bold<\/b>/);
});

test('sanitize blocks javascript: links', () => {
  const out = sanitize('<a href="javascript:alert(1)">click</a>');
  assert.equal(out.includes('javascript:'), false);
});
