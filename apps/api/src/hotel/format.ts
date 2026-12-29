const euros = new Intl.NumberFormat('en-IE', {style: 'currency', currency: 'EUR'});
const day = new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeZone: 'UTC'});

export function formatEuros(cents: number) {
  return euros.format(cents / 100);
}

export function formatDates(startDate: string, endDate: string) {
  const start = day.format(new Date(startDate));

  return startDate === endDate ? start : `${start} to ${day.format(new Date(endDate))}`;
}

/** Counts both dates: an event from the 19th to the 20th takes two days. */
export function countDays(startDate: string, endDate: string) {
  return Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1;
}
