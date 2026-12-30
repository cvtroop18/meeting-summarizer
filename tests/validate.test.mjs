import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRequest, validateEmailRequest } from '../worker/validate.js';
import { RELAY_URL, TRANSFORMERS_URL } from '../src/config.js';

const good = {
  to: 'carter@example.com',
  subject: 'Meeting summary',
  date: '2026-12-29',
  pdfBase64: Buffer.from('%PDF-1.4 test').toString('base64'),
};

test('accepts valid allowlisted PDF request', () => {
  assert.equal(validateRequest(good, ['carter@example.com']).ok, true);
});

test('rejects recipient outside allowlist and malformed address', () => {
  assert.equal(validateRequest(good, ['other@example.com']).ok, false);
  assert.equal(validateRequest({ ...good, to: 'bad' }, ['bad']).ok, false);
});

test('rejects oversized and non-PDF payloads', () => {
  const big = { ...good, pdfBase64: Buffer.from('%PDF' + '.'.repeat(30)).toString('base64') };
  assert.equal(validateRequest(big, ['carter@example.com'], 20).ok, false);
  assert.equal(validateRequest({ ...good, pdfBase64: Buffer.from('not pdf').toString('base64') }, ['carter@example.com']).ok, false);
});

test('rejects header injection, invalid date, and corrupt body', () => {
  assert.equal(validateRequest({ ...good, subject: 'OK\r\nBcc: x' }, ['carter@example.com']).ok, false);
  assert.equal(validateRequest({ ...good, date: '2026-02-30' }, ['carter@example.com']).ok, false);
  assert.equal(validateEmailRequest(null, {}).ok, false);
});

test('safe browser relay default is disabled and library version is pinned', () => {
  assert.equal(RELAY_URL, '');
  assert.match(TRANSFORMERS_URL, /@huggingface\/transformers@3\.5\.2\//);
});
