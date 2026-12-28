const formatter = new Intl.NumberFormat('en-IE', {style: 'currency', currency: 'EUR'});

export function formatEuros(cents: number) {
  return formatter.format(cents / 100);
}
