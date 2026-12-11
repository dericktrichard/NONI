/** Why an author may not change their argument, or null when they may. Hidden ones stay with moderators. */
export function ownArgumentIssue(status: unknown): string | null {
  return status === "hidden" ? "A moderator hid this argument, so it cannot be changed." : null;
}
