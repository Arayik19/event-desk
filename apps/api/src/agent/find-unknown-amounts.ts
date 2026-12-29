const AMOUNT =
  /(€|\beur\b)?\s*(\d+(?:[.,]\d+)*)\s*(k\b)?\s*(€|%|eur\b|euros?\b|percent\b|prozent\b)?/gi;

/**
 * Returns the amounts and percentages in `message` that do not appear in `known`.
 * This is how a price or discount that the AI made up is stopped before staff see it.
 */
export function findUnknownAmounts(message: string, known: string) {
  const knownKeys = new Set(listAmounts(known).map(({key}) => key));

  return listAmounts(message)
    .filter(({key}) => !knownKeys.has(key))
    .map(({text}) => text);
}

function listAmounts(text: string) {
  return [...text.matchAll(AMOUNT)].flatMap(([match, before, number, thousands, after]) => {
    if (!before && !after) return [];

    const isPercent = after !== undefined && /^(%|percent|prozent)$/i.test(after);
    const value = toNumber(number!) * (thousands ? 1000 : 1);

    return [{key: `${isPercent ? 'percent' : 'euro'}:${value}`, text: match.trim()}];
  });
}

/** Reads both 2,400.50 and 2.400,50. One or two digits after the last mark are decimals. */
function toNumber(text: string) {
  const [, whole = '', decimals = '0'] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(text) ?? [];

  return Number(`${whole.replace(/[.,]/g, '')}.${decimals}`);
}
