/** "$29.99" or "Item total: $29.99" -> 29.99 */
export function parsePrice(text: string): number {
  const match = text.match(/\$(\d+(?:\.\d{2})?)/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Number(match[1]);
}

/** Sum in cents to avoid floating point drift when comparing money values. */
export function sumCents(values: number[]): number {
  return values.reduce((total, value) => total + Math.round(value * 100), 0);
}
