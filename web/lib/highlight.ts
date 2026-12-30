import type { Highlight } from "./types";

export interface Segment {
  text: string;
  highlight: Highlight | null;
}

// The API counts positions in Unicode code points, the way Python does.
// JavaScript strings count UTF-16 units, so an emoji or other character
// outside the basic plane takes two. Splitting into code points first keeps
// every highlight on the right letters.
export function splitByHighlights(text: string, highlights: Highlight[]): Segment[] {
  const points = Array.from(text);
  const sorted = [...highlights]
    .filter((h) => h.start >= 0 && h.end <= points.length && h.end > h.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const highlight of sorted) {
    if (highlight.start < cursor) continue; // overlaps an earlier span
    if (highlight.start > cursor) {
      segments.push({ text: points.slice(cursor, highlight.start).join(""), highlight: null });
    }
    segments.push({ text: points.slice(highlight.start, highlight.end).join(""), highlight });
    cursor = highlight.end;
  }
  if (cursor < points.length) segments.push({ text: points.slice(cursor).join(""), highlight: null });
  return segments;
}
