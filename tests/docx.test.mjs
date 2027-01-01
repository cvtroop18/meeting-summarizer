import test from 'node:test';
import assert from 'node:assert/strict';
import { createDocx } from '../src/docx.js';

test('creates a summary-only OOXML document with escaped text and bold formatting', () => {
  const bytes = createDocx({ date: '2026-12-31', summary: { decisions: [{ text: 'Use <safe> & "sound"', owner: 'A & B' }] }, segments: [{ time: '00:12', text: 'Transcript-only text.' }] });
  assert.ok(bytes instanceof Uint8Array);
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  const zipText = new TextDecoder().decode(bytes);
  assert.ok(zipText.includes('word/document.xml'));
  assert.ok(zipText.includes('<w:b/>'));
  assert.ok(zipText.includes('Use &lt;safe&gt; &amp; &quot;sound&quot;'));
  assert.ok(zipText.includes('A &amp; B'));
  assert.ok(zipText.includes('Decisions'));
  assert.ok(zipText.includes('Use &lt;safe&gt; &amp; &quot;sound&quot;'));
  assert.ok(!zipText.includes('Transcript-only text.'));
  assert.ok(!zipText.includes('Transcript</w:t>'));
});

test('empty input still creates a valid document package', () => {
  const bytes = createDocx(null);
  const text = new TextDecoder().decode(bytes);
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.ok(text.includes('[Content_Types].xml'));
  assert.ok(text.includes('_rels/.rels'));
  assert.ok(text.includes('word/document.xml'));
  assert.ok(!text.includes('No transcript recorded.'));
});
