/** The remembered tab if it still exists for this viewer, otherwise the fallback */
export function pickTab(stored: string | null, ids: readonly string[], fallback: string): string {
  return stored !== null && ids.includes(stored) ? stored : fallback;
}
