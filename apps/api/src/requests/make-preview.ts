const PREVIEW_LENGTH = 140;

/** One line of plain text, cut between words. */
export function makePreview(body: string) {
  const line = body.replace(/\s+/g, ' ').trim();

  if (line.length <= PREVIEW_LENGTH) return line;

  return `${line.slice(0, PREVIEW_LENGTH).replace(/\s\S*$/, '')}…`;
}
