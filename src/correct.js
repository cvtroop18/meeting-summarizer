function preserveCase(source, replacement) {
  if (source === source.toUpperCase()) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

function near(text, index, length, pattern) {
  const from = Math.max(0, index - 65);
  const to = Math.min(text.length, index + length + 65);
  return pattern.test(text.slice(from, to));
}

export function correctText(text) {
  if (typeof text !== 'string' || !text) return text;
  const rules = [
    [/\bbreak\b/gi, (s, t, i) => near(t, i, s.length, /\b(?:pedal|rotor|caliper)s?\b/i) ? 'brake' : null],
    [/\bprinciple\b/gi, (s, t, i) => near(t, i, s.length, /\b(?:school|administrator)s?\b/i) ? 'principal' : null],
    [/\bstationary\b/gi, (s, t, i) => near(t, i, s.length, /\b(?:paper|letterhead|envelope)s?\b/i) ? 'stationery' : null],
    [/\bcompliment\b/gi, (s, t, i) => near(t, i, s.length, /\b(?:pairs|goes\s+well|matches)\b/i) ? 'complement' : null],
    [/\bloose\b/gi, (s, t, i) => /\b(?:will|to|can|could|might)\s+$/i.test(t.slice(Math.max(0, i - 24), i)) ? 'lose' : null],
    [/\bthan\b/gi, (s, t, i) => /\b(?:and|but)\s+$/i.test(t.slice(Math.max(0, i - 16), i)) ? 'then' : null],
    [/\btheir\b/gi, (s, t, i) => /^\s+(?:is|are|was|were)\b/i.test(t.slice(i + s.length, i + s.length + 16)) ? 'there' : null],
  ];
  let result = text;
  for (const [pattern, choose] of rules) {
    result = result.replace(pattern, (match, offset, whole) => {
      const replacement = choose(match, whole, offset);
      return replacement ? preserveCase(match, replacement) : match;
    });
  }
  return result;
}
