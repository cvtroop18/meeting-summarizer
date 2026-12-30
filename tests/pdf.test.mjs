import test from 'node:test';
import assert from 'node:assert/strict';
import { createPdf } from '../src/pdf.js';

test('creates a valid PDF with escaped text and transcript', () => {
  const bytes = createPdf({
    date: '2026-12-29',
    summary: { decisions: [{ text: 'We chose (A)\\ B.' }], actions: [], questions: [], points: [] },
    segments: [{ time: '00:10', text: 'Hello meeting.' }],
  });
  const pdf = new TextDecoder().decode(bytes);
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.match(pdf, /xref\n/);
  assert.match(pdf, /\\\(A\\\)\\\\ B\./);
  assert.match(pdf, /Hello meeting/);
  assert.match(pdf, /%%EOF/);
});

test('paginates long transcript into multiple pages', () => {
  const bytes = createPdf({
    segments: Array.from({ length: 180 }, (_, index) => ({
      time: '00:00',
      text: `Segment ${index} has enough words to occupy the transcript page and preserve pagination.`,
    })),
  });
  const pdf = new TextDecoder().decode(bytes);
  assert.match(pdf, /\/Count [2-9]/);
});

test('empty/corrupt input still produces a plain valid PDF', () => {
  assert.ok(new TextDecoder().decode(createPdf(null)).startsWith('%PDF-1.4'));
});
