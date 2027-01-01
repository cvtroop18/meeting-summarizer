import test from 'node:test';
import assert from 'node:assert/strict';
import { micErrorMessage } from '../src/mic-errors.js';

const cases = [
  ['NotAllowedError', 'browser site settings', 'System Settings > Privacy & Security > Microphone', 'Settings > Privacy > Microphone'],
  ['SecurityError', 'browser site settings', 'System Settings > Privacy & Security > Microphone', 'Settings > Privacy > Microphone'],
  ['NotFoundError', 'No microphone was found'],
  ['NotReadableError', 'Close other apps or tabs'],
  ['OverconstrainedError', 'requested audio settings'],
  ['OtherError', 'Check your microphone connection']
];
for (const [name, ...phrases] of cases) test(`mic error guidance for ${name}`, () => {
  const message = micErrorMessage({ name });
  assert.ok(message.includes(name));
  for (const phrase of phrases) assert.ok(message.includes(phrase), `${message} should include ${phrase}`);
});
