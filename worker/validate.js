const EMAIL = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

export function validateRequest(body, allowedRecipients = [], maxBytes = 2 * 1024 * 1024) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Invalid request' };
  const { to, subject, date, pdfBase64 } = body;
  if (typeof to !== 'string' || !EMAIL.test(to.trim())) return { ok: false, error: 'Invalid recipient' };
  if (!allowedRecipients.map(value => value.trim().toLowerCase()).includes(to.trim().toLowerCase())) {
    return { ok: false, error: 'Recipient is not allowed' };
  }
  if (typeof subject !== 'string' || subject.length < 1 || subject.length > 160 || /[\r\n\x00-\x1f\x7f]/.test(subject)) {
    return { ok: false, error: 'Invalid subject' };
  }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z')) || new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) {
    return { ok: false, error: 'Invalid date' };
  }
  if (typeof pdfBase64 !== 'string' || !pdfBase64 || pdfBase64.length > Math.ceil(maxBytes / 3) * 4 + 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(pdfBase64)) {
    return { ok: false, error: 'Invalid PDF' };
  }
  let bytes;
  try { bytes = Uint8Array.from(atob(pdfBase64), character => character.charCodeAt(0)); }
  catch { return { ok: false, error: 'Invalid PDF' }; }
  if (bytes.length > maxBytes) return { ok: false, error: 'PDF is too large' };
  if (new TextDecoder().decode(bytes.slice(0, 4)) !== '%PDF') return { ok: false, error: 'Invalid PDF' };
  return { ok: true, value: { to: to.trim(), subject, date, pdfBase64, bytes } };
}

export function validateEmailRequest(body, env = {}) {
  return validateRequest(body, (env.ALLOWED_RECIPIENTS || '').split(',').filter(Boolean), Number(env.MAX_PDF_BYTES) || 2 * 1024 * 1024);
}
