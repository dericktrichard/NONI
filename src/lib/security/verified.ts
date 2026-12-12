/** Writes need a verified email, except the few that only touch the person's own data and must stay reachable. */
export function blocksUnverified(emailVerified: unknown, allowUnverified?: boolean): boolean {
  return emailVerified !== true && allowUnverified !== true;
}
