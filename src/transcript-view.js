export function visibleSegments(segments, limit = 200) {
  return segments.slice(Math.max(0, segments.length - limit));
}
