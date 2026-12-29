export type LetterPart = {text: string; isQuoted: boolean};

/** Cuts the letter into plain and quoted parts. Quotes that overlap become one part. */
export function splitByQuotes(body: string, quotes: string[]): LetterPart[] {
  const ranges = quotes
    .map((quote) => ({start: body.indexOf(quote), length: quote.length}))
    .filter(({start, length}) => start >= 0 && length > 0)
    .sort((a, b) => a.start - b.start);
  const parts: LetterPart[] = [];
  let position = 0;

  const push = (end: number, isQuoted: boolean) => {
    if (end > position) parts.push({text: body.slice(position, end), isQuoted});
    position = Math.max(position, end);
  };

  ranges.forEach(({start, length}, index) => {
    if (start < position) return;

    let end = start + length;

    for (const next of ranges.slice(index + 1)) {
      if (next.start >= end) break;
      end = Math.max(end, next.start + next.length);
    }

    push(start, false);
    push(end, true);
  });
  push(body.length, false);

  return parts;
}
