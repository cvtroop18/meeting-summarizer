import test from 'node:test';
import assert from 'node:assert/strict';
import { correctText } from '../src/correct.js';

const cases = [
  ['The break near the pedal is worn.', 'The brake near the pedal is worn.', 'The break is worn.'],
  ['The principle spoke at school.', 'The principal spoke at school.', 'The principle matters.'],
  ['Use stationary for the letterhead.', 'Use stationery for the letterhead.', 'The car is stationary.'],
  ['That compliment matches the pair.', 'That complement matches the pair.', 'She gave a compliment.'],
  ['We will loose the file.', 'We will lose the file.', 'The rope is loose.'],
  ['And than we can begin.', 'And then we can begin.', 'Greater than before.'],
  ['Their is a concern.', 'There is a concern.', 'Their concern is clear.'],
];

for (const [input, expected, unchanged] of cases) {
  test(`corrects only strongly cued form: ${input}`, () => {
    assert.equal(correctText(input), expected);
    assert.equal(correctText(unchanged), unchanged);
  });
}

test('preserves capitalization', () => {
  assert.equal(correctText('BREAK by the pedal; THEIR is a concern.'), 'BRAKE by the pedal; THERE is a concern.');
});
