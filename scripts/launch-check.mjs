// Launch checks that need no sign-in and almost no database reads.
// Usage: node scripts/launch-check.mjs https://www.noniscale.site [--pages]
import tls from "node:tls";

const base = (process.argv[2] ?? "").replace(/\/$/, "");
const withPages = process.argv.includes("--pages");
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/launch-check.mjs https://www.example.com [--pages]");
  process.exit(2);
}
const url = new URL(base);
const results = { PASS: 0, WARN: 0, FAIL: 0 };
const say = (level, name, note = "") => {
  results[level] += 1;
  console.log(`${level.padEnd(4)}  ${name}${note ? `  (${note})` : ""}`);
};
const check = (ok, name, note, level = "FAIL") => say(ok ? "PASS" : level, name, ok ? "" : note);

async function get(path, init = {}) {
  const started = performance.now();
  const response = await fetch(base + path, { redirect: "manual", ...init });
  const text = init.method === "HEAD" ? "" : await response.text();
  return { response, text, ms: Math.round(performance.now() - started), status: response.status };
}
const header = (r, name) => r.response.headers.get(name);

async function main() {
  console.log(`Checking ${base}\n`);

  // Pages that read nothing from the database
  for (const path of ["/about", "/powerscaling", "/terms", "/privacy", "/content-policy"]) {
    const r = await get(path);
    check(r.status === 200, `${path} answers 200`, `got ${r.status}`);
    if (r.status !== 200) continue;
    const html = r.text;
    const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
    check(/<title>[^<]{5,}/.test(html), `${path} has a title`, "missing");
    check(/<meta name="description" content="[^"]{30,}/.test(html), `${path} has a description`, "missing or short");
    check(/<link rel="canonical"/.test(html), `${path} has a canonical link`, "missing", "WARN");
    check(/<html[^>]*\blang="/.test(html), `${path} sets the page language`, "missing");
    check(h1 === 1, `${path} has one h1`, `found ${h1}`, "WARN");
    check(r.ms < 1500, `${path} answers fast`, `${r.ms} ms`, "WARN");
  }

  const about = await get("/about");
  const rules = [
    ["x-content-type-options", /nosniff/i],
    ["referrer-policy", /./],
    ["permissions-policy", /./],
    ["cross-origin-opener-policy", /same-origin/],
  ];
  for (const [name, pattern] of rules)
    check(pattern.test(header(about, name) ?? ""), `header ${name}`, "missing or unexpected");
  if (url.protocol === "https:")
    check(/max-age=\d{7,}/.test(header(about, "strict-transport-security") ?? ""), "header strict-transport-security", "missing or short", "WARN");
  const csp = header(about, "content-security-policy") ?? header(about, "content-security-policy-report-only");
  check(Boolean(csp), "content security policy present", "none");
  check(!header(about, "x-powered-by"), "x-powered-by hidden", "header is sent", "WARN");
  check(/frame-ancestors/.test(csp ?? "") || Boolean(header(about, "x-frame-options")), "clickjacking protection", "no frame-ancestors or x-frame-options", "WARN");

  // Files
  for (const [path, type] of [["/robots.txt", /text\/plain/], ["/opengraph-image.png", /image\/png/], ["/twitter-image.png", /image\/png/], ["/sw.js", /javascript/]]) {
    const r = await get(path, { method: "HEAD" });
    check(r.status === 200 && type.test(header(r, "content-type") ?? ""), `${path} is served`, `status ${r.status}, ${header(r, "content-type")}`);
  }
  const robots = await get("/robots.txt");
  check(/sitemap:/i.test(robots.text), "robots.txt points to the sitemap", "no Sitemap line");
  check(/disallow:\s*\/admin/i.test(robots.text) || /disallow:\s*\/api/i.test(robots.text), "robots.txt keeps admin or api out", "not listed", "WARN");

  // Errors and gates
  const missing = await get("/this-page-does-not-exist-launch-check");
  check(missing.status === 404, "unknown address gives 404", `got ${missing.status}`);
  check(!/at\s+\S+\s+\(.*:\d+:\d+\)|node_modules/.test(missing.text), "404 page shows no stack trace", "stack details visible");
  const gate = await get("/matchups/%00/x");
  check([400, 404].includes(gate.status), "impossible matchup address refused", `got ${gate.status}`);

  // The write guard: a request that claims another origin is refused before any work is done
  for (const path of ["/api/aura", "/api/idols/doubt", "/api/profile/image", "/api/admin/team"]) {
    const r = await get(path, { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: "{}" });
    check([401, 403, 404, 405].includes(r.status), `${path} refuses a foreign origin`, `got ${r.status}`);
  }
  const anon = await get("/admin");
  check([401, 403, 404, 307, 308].includes(anon.status), "/admin hidden when signed out", `got ${anon.status}`);

  // Health
  const health = await get("/api/health");
  let state = "";
  try { state = JSON.parse(health.text).status; } catch { /* below */ }
  check(["ok", "busy", "down"].includes(state), "/api/health answers", `got ${health.status}`);
  if (state && state !== "ok") say("WARN", "/api/health is not ok", state);

  // Address redirects: follow up to three hops, the end must be the main https address
  if (url.hostname.startsWith("www.")) {
    const apex = url.hostname.slice(4);
    for (const scheme of ["http", "https"]) {
      let at = `${scheme}://${apex}/`;
      try {
        for (let hop = 0; hop < 3; hop += 1) {
          const r = await fetch(at, { redirect: "manual" });
          const to = r.headers.get("location");
          if (![301, 302, 307, 308].includes(r.status) || !to) break;
          at = new URL(to, at).href;
        }
        check(at.startsWith(`https://${url.hostname}`), `${scheme}://${apex} ends at ${base}`, `ended at ${at}`);
      } catch (error) {
        say("FAIL", `${scheme}://${apex} reachable`, error.cause?.code ?? error.message);
      }
    }
  }

  // Certificate and mail records
  if (url.protocol === "https:") {
    await new Promise((resolve) => {
      const socket = tls.connect(443, url.hostname, { servername: url.hostname }, () => {
        const days = Math.floor((new Date(socket.getPeerCertificate().valid_to) - Date.now()) / 864e5);
        check(days > 14, "certificate valid", `expires in ${days} days`);
        socket.end();
        resolve();
      });
      socket.on("error", (error) => { say("FAIL", "certificate reachable", error.message); resolve(); });
    });
    const root = url.hostname.replace(/^www\./, "");
    // Looked up through Google's public DNS over HTTPS, so a blocked local resolver cannot give a false failure
    const doh = async (name, type) => {
      const answer = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: "application/dns-json" } });
      const body = await answer.json();
      return (body.Answer ?? []).map((a) => String(a.data).replace(/"\s+"/g, "").replace(/^"|"$/g, ""));
    };
    const lookup = async (name, type, label, test, advice, level = "FAIL") => {
      try {
        check((await doh(name, type)).some(test), label, advice, level);
      } catch {
        say("WARN", label, "could not look this up from here");
      }
    };
    await lookup(root, "TXT", "SPF record", (v) => v.startsWith("v=spf1"), "none");
    await lookup(`_dmarc.${root}`, "TXT", "DMARC record", (v) => v.startsWith("v=DMARC1"), `none; add v=DMARC1; p=none; rua=mailto:hello@${root}`, "WARN");
    for (const selector of ["firebase1", "firebase2"])
      await lookup(`${selector}._domainkey.${root}`, "CNAME", `DKIM ${selector}`, (v) => v.length > 0, "none");
    await lookup(root, "MX", "MX record (mail in)", (v) => v.length > 0, "none");
  }

  // Optional: a few real pages from the sitemap (each may cost some database reads)
  if (withPages) {
    const map = await get("/sitemap.xml");
    const locs = [...map.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    check(locs.length > 0, `sitemap lists ${locs.length} addresses`, "empty");
    check(locs.every((loc) => loc.startsWith(base)), "sitemap uses the main address", "some addresses use another host", "WARN");
    for (const loc of locs.sort(() => Math.random() - 0.5).slice(0, 5)) {
      const r = await get(loc.replace(base, ""));
      check(r.status === 200, `sample ${loc.replace(base, "")}`, `got ${r.status}`);
    }
  }

  console.log(`\n${results.PASS} passed, ${results.WARN} warnings, ${results.FAIL} failed`);
  process.exit(results.FAIL > 0 ? 1 : 0);
}
main().catch((error) => { console.error(error); process.exit(2); });
