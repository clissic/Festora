export function formatPrice(cents: number, currency = 'USD'): string {
  if (currency === 'USD' && cents % 100 === 0) return `USD ${cents / 100}`;
  return `${currency} ${(cents / 100).toFixed(2)}`;
}
