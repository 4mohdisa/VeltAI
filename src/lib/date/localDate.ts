// The device's local calendar day, the one place the app builds it. No imports, so any module,
// the food store included, can use it without an import cycle.

/** YYYY-MM-DD for `d` (now by default) in the DEVICE's calendar, never UTC: a log made at 9pm
 *  local must not be filed under tomorrow, nor an Australian morning brief under yesterday. */
export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
