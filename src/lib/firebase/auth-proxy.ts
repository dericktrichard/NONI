/** Firebase project ids are 4 to 30 lowercase letters, digits and hyphens */
const PROJECT_ID = /^[a-z][a-z0-9-]{2,28}[a-z0-9]$/;

/**
 * Lets the sign-in handler run on our own domain. Only the two paths Firebase needs are forwarded,
 * and only to this project's own Firebase address. Needs NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN set to our domain.
 */
export function authProxyRewrites(projectId: string | undefined) {
  if (!projectId || !PROJECT_ID.test(projectId)) return [];
  const origin = "https://" + projectId + ".firebaseapp.com";
  return [
    { source: "/__/auth/:path*", destination: origin + "/__/auth/:path*" },
    { source: "/__/firebase/init.json", destination: origin + "/__/firebase/init.json" },
  ];
}
