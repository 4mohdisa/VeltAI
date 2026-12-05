// The device's local calendar day: the one place the app builds it, parses it and steps it.
// No imports, so any module, the food store included, can use it without an import cycle.

/** YYYY-MM-DD for `d` (now by default) in the DEVICE's calendar, never UTC: a log made at 9pm
 *  local must not be filed under tomorrow, nor an Australian morning brief under yesterday. */
export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Parse an ISO day into a LOCAL midnight Date. `new Date('2026-01-15')` parses
 *  as UTC and lands on the previous day west of Greenwich. */
export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** `iso` shifted by whole days, as ISO. */
export function addDays(iso: string, delta: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + delta);
  return isoDate(d);
}
