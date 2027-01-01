import test from 'node:test';
import assert from 'node:assert/strict';
import { createPdf } from '../src/pdf.js';

test('creates a valid summary-only PDF with escaped text', () => {
  const bytes = createPdf({
    date: '2026-12-29',
    summary: { decisions: [{ text: 'We chose (A)\\ B.' }], actions: [], questions: [], points: [] },
    segments: [{ time: '00:10', text: 'Hello meeting.' }],
  });
  const pdf = new TextDecoder().decode(bytes);
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.match(pdf, /xref\n/);
  assert.match(pdf, /\\\(A\\\)\\\\ B\./);
  assert.doesNotMatch(pdf, /Hello meeting/);
  assert.match(pdf, /%%EOF/);
});

test('paginates long summary into multiple pages', () => {
  const bytes = createPdf({
    summary: { decisions: Array.from({ length: 180 }, (_, index) => `Decision ${index} has enough words to occupy pages and preserve pagination.`) },
  });
  const pdf = new TextDecoder().decode(bytes);
  assert.match(pdf, /\/Count [2-9]/);
});

test('PDF excludes transcript-only text and includes summary items', () => {
  const pdf = new TextDecoder().decode(createPdf({
    date: '2026-12-31',
    summary: { decisions: [{ text: 'Approve the launch plan.' }] },
    segments: [{ text: 'Transcript-only confidential sentence.' }],
  }));
  assert.match(pdf, /Approve the launch plan\./);
  assert.doesNotMatch(pdf, /Transcript-only confidential sentence/);
  assert.doesNotMatch(pdf, /Transcript/);
});

test('empty/corrupt input still produces a plain valid PDF', () => {
  assert.ok(new TextDecoder().decode(createPdf(null)).startsWith('%PDF-1.4'));
});
