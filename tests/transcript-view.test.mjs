import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleSegments } from '../src/transcript-view.js';

test('visible transcript is capped at the most recent 200 segments by default', () => {
  const segments = Array.from({ length: 250 }, (_, index) => ({ text: String(index) }));
  const shown = visibleSegments(segments);
  assert.equal(shown.length, 200);
  assert.equal(shown[0].text, '50');
  assert.equal(shown.at(-1).text, '249');
});

test('visible transcript supports a caller-supplied limit and does not mutate input', () => {
  const segments = [{ text: 'a' }, { text: 'b' }, { text: 'c' }];
  assert.deepEqual(visibleSegments(segments, 2), segments.slice(1));
  assert.equal(segments.length, 3);
});
