import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSummary } from '../src/extract.js';

test('classifies decisions, actions, questions, and points', () => {
  const summary = extractSummary(['We decided to launch the pilot. Alex will prepare budget tomorrow. What is the target date? The customer project has a clear goal.']);
  assert.equal(summary.decisions.length, 1);
  assert.equal(summary.actions[0].owner, 'Alex');
  assert.equal(summary.actions[0].date, 'tomorrow');
  assert.equal(summary.questions.length, 1);
  assert.equal(summary.points.length, 1);
});

test('deduplicates normalized repeats and flags changed decision context', () => {
  const summary = extractSummary(['We decided to use the first plan.', 'We decided to use the first plan!', 'We changed the first plan.']);
  assert.equal(summary.decisions.length, 2);
  assert.equal(summary.decisions[0].possiblySuperseded, true);
  assert.equal(summary.decisions[1].possiblySuperseded, true);
});

test('handles empty and corrupt inputs without inventing content', () => {
  assert.deepEqual(extractSummary(null), { decisions: [], actions: [], questions: [], points: [] });
  assert.deepEqual(extractSummary([null, {}, 3]), { decisions: [], actions: [], questions: [], points: [] });
});

test('a sentence ending in a question mark is an open question', () => {
  const summary = extractSummary(['What date should we use for the customer review?']);
  assert.equal(summary.questions.length, 1);
  assert.equal(summary.actions.length, 0);
});
