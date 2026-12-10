/**
 * Sign-in by full-page redirect only works when the sign-in handler lives on the same site as the
 * page. On any other address (localhost, a preview deployment) the browser drops the result of the
 * trip without an error, so those use the popup instead.
 */
export const canRedirect = (authDomain: string | undefined, host: string): boolean =>
  authDomain !== undefined && authDomain !== "" && authDomain === host;
