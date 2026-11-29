/** Which notices the inbox shows: every unread one, then older read ones until there are `history` in all */
export function selectNotices<T extends { read: boolean; at: number }>(
  items: readonly T[],
  history: number,
): T[] {
  const sorted = [...items].sort((a, b) => b.at - a.at);
  let room = Math.max(0, history - sorted.filter((item) => !item.read).length);
  const picked: T[] = [];
  for (const item of sorted) {
    if (!item.read) {
      picked.push(item);
    } else if (room > 0) {
      picked.push(item);
      room -= 1;
    }
  }
  return picked;
}
