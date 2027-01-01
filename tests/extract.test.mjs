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

test('deduplicates normalized repeats without superseded metadata', () => {
  const summary = extractSummary(['We decided to use the first plan.', 'We decided to use the first plan!', 'We changed the first plan.']);
  assert.equal(summary.decisions.length, 2);
  assert.ok(summary.decisions.every(item => !Object.hasOwn(item, 'possiblySuperseded')));
});

test('normal transcript items have no superseded flag or label', () => {
  const summary = extractSummary(['The team reviewed the customer launch plan. Alex will prepare the budget tomorrow.']);
  const items = Object.values(summary).flat();
  assert.ok(items.length > 0);
  assert.ok(items.every(item => !Object.hasOwn(item, 'possiblySuperseded')));
  assert.ok(items.every(item => !item.text.includes('Possibly superseded')));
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

test('joins segment fragments before sentence splitting and capitalizes item text', () => {
  const summary = extractSummary(['the team reviewed the customer', 'launch plan. the group discussed the timeline.']);
  assert.equal(summary.points.length, 2);
  assert.equal(summary.points[0].text, 'The team reviewed the customer launch plan.');
  assert.ok(Object.values(summary).flat().every(item => item.text[0] === item.text[0].toUpperCase()));
});

test('drops key points with fewer than four words', () => {
  const summary = extractSummary(['A short fragment. The customer plan has clear goals.']);
  assert.deepEqual(summary.points.map(item => item.text), ['The customer plan has clear goals.']);
});
