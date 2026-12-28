export const PUSH = { maxDevices: 5, ttlSeconds: 6 * 60 * 60, timeoutMs: 4000 } as const;

const SERVICES: readonly RegExp[] = [
  /^fcm\.googleapis\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      url.username === "" &&
      url.password === "" &&
      SERVICES.some((pattern) => pattern.test(url.hostname))
    );
  } catch {
    return false;
  }
}

const safeHref = (href: string): string =>
  href.startsWith("/") && !href.startsWith("//") && !href.includes("\\") ? href : "/";

export function pushPayload(input: { text: string; href: string; tag: string }): string {
  return JSON.stringify({
    body: input.text.slice(0, 200),
    href: safeHref(input.href),
    tag: input.tag.slice(0, 80),
  });
}
