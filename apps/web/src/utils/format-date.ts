const formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function formatDate(iso: string) {
  return formatter.format(new Date(iso));
}
