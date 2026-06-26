/** Short unique id, safe across browsers (falls back if randomUUID is absent). */
export function uid(prefix = ''): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}${prefix ? '_' : ''}${Date.now().toString(36)}${rnd}`;
}
