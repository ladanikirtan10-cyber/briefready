import * as chrono from "chrono-node";
import { ExtractedDateInfo } from "./types";

const VAGUE_TIME_PATTERNS = [
  { pattern: /\b(asap|as soon as possible)\b/gi, context: "Urgency without target date" },
  { pattern: /\b(quickly|urgent|urgently|immediately|right away)\b/gi, context: "Subjective delivery speed" },
  { pattern: /\b(soon|shortly|in a bit|few days|couple of weeks|few weeks)\b/gi, context: "Unanchored timeframe" },
];

/**
 * Extracts concrete dates via chrono-node and separates them from ambiguous urgency phrases.
 */
export function extractDatesFromText(text: string): ExtractedDateInfo[] {
  const results: ExtractedDateInfo[] = [];
  const seenRanges = new Set<string>();

  const parsed = chrono.parse(text, new Date(), { forwardDate: true });
  for (const item of parsed) {
    const start = item.index;
    const end = item.index + item.text.length;
    const key = `${start}:${end}`;
    if (seenRanges.has(key)) continue;
    seenRanges.add(key);

    const dateObj = item.start.date();
    const isSpecific =
      item.start.isCertain("day") ||
      item.start.isCertain("month") ||
      item.start.isCertain("weekday");

    results.push({
      rawText: item.text,
      parsedDateISO: Number.isNaN(dateObj.getTime()) ? null : dateObj.toISOString().slice(0, 10),
      isAmbiguous: !isSpecific,
      context: isSpecific ? "Concrete date reference parsed" : "Partial or relative date reference",
      matchRange: { start, end },
    });
  }

  for (const { pattern, context } of VAGUE_TIME_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = results.some(
        (r) => r.matchRange && start < r.matchRange.end && end > r.matchRange.start
      );
      if (!overlaps) {
        results.push({
          rawText: match[0],
          parsedDateISO: null,
          isAmbiguous: true,
          context,
          matchRange: { start, end },
        });
      }
    }
  }

  return results;
}
