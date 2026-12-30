import { validateEmailRequest } from './validate.js';

const limits = new Map();

function response(status, message, origin, extra = {}) {
  return new Response(JSON.stringify(message ? { error: message } : {}), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': origin || 'null',
      vary: 'Origin',
      ...extra,
    },
  });
}

export default {
  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN || '';
    const origin = request.headers.get('Origin');
    if (!allowed || origin !== allowed) return response(403, 'Forbidden', allowed);
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': allowed,
          'access-control-allow-methods': 'POST, OPTIONS',
          'access-control-allow-headers': 'content-type',
          'access-control-max-age': '600',
          vary: 'Origin',
        },
      });
    }
    if (request.method !== 'POST') return response(405, 'Method not allowed', allowed, { allow: 'POST, OPTIONS' });

    let body;
    try { body = await request.json(); }
    catch { return response(400, 'Invalid request', allowed); }
    const valid = validateEmailRequest(body, env);
    if (!valid.ok) return response(400, valid.error, allowed);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const now = Date.now();
    const recent = (limits.get(ip) || []).filter(time => now - time < 60 * 60 * 1000);
    if (recent.length >= 5) return response(429, 'Too many requests', allowed);
    recent.push(now);
    limits.set(ip, recent);

    try {
      const { to, subject, date, pdfBase64 } = valid.value;
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: [to],
          subject,
          html: '<p>Your meeting summary PDF is attached.</p>',
          attachments: [{ filename: `meeting-summary-${date}.pdf`, content: pdfBase64 }],
        }),
      });
      if (!result.ok) return response(502, 'Email could not be sent', allowed);
      return response(200, '', allowed);
    } catch {
      return response(502, 'Email could not be sent', allowed);
    }
  },
};
