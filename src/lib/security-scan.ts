import "server-only";
import { promises as dns } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import type { TLSSocket } from "node:tls";

/**
 * Futels Security's free website check. It only looks at what any visitor's browser sees:
 * one page load over HTTPS, the HTTP → HTTPS redirect, the certificate, and public DNS
 * records for email. It never probes paths, guesses passwords or sends attack payloads.
 *
 * Safety: only ports 80/443, no IP-literal or private targets, and every connection resolves
 * the hostname itself and refuses private, loopback, link-local and other internal addresses
 * (so a public name can't be pointed at an internal one, even mid-scan or via a redirect).
 */

export type CheckStatus = "pass" | "warn" | "fail" | "info";
export type CheckGroup = "connection" | "headers" | "cookies" | "email";
export type Check = {
  id: string;
  group: CheckGroup;
  status: CheckStatus;
  /** English text; translated where it's shown. `{x}` placeholders are filled from `vars`. */
  title: string;
  detail: string;
  fix?: string;
  vars?: Record<string, string | number>;
};
export type ScanResult = {
  host: string;
  finalUrl: string;
  scannedAt: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  checks: Check[];
};
export class ScanError extends Error {
  constructor(public code: "bad-url" | "private" | "unreachable" | "timeout") {
    super(code);
  }
}

const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;
const USER_AGENT = "FutelsSecurityCheck/1.0 (+https://www.futels.com/futels-security)";

// ---------- target validation ----------

/** "example.com", "https://example.com/page" → a normalised https URL, or throws. */
export function normaliseTarget(input: string): URL {
  const raw = input.trim();
  if (!raw || raw.length > 300) throw new ScanError("bad-url");
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new ScanError("bad-url");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ScanError("bad-url");
  if (url.username || url.password) throw new ScanError("bad-url");
  if (url.port && url.port !== "80" && url.port !== "443") throw new ScanError("bad-url");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (net.isIP(host.replace(/^\[|\]$/g, ""))) throw new ScanError("private"); // names only
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host)) throw new ScanError("bad-url");
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|example|invalid|onion)$/.test(host)) throw new ScanError("private");
  return new URL(`https://${host}${url.pathname === "/" ? "/" : url.pathname}${url.search}`);
}

function isPublicAddress(address: string): boolean {
  if (net.isIPv4(address)) {
    const [a, b] = address.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false; // this-net, private, loopback, multicast/reserved
    if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
    if (a === 169 && b === 254) return false; // link-local (cloud metadata lives here)
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || b === 0)) return false; // private, IETF/TEST-NET-1 region
    if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking
    return true;
  }
  if (net.isIPv6(address)) {
    const v6 = address.toLowerCase();
    if (v6 === "::" || v6 === "::1") return false;
    const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    if (/^(fc|fd|fe[89ab]|ff)/.test(v6)) return false; // unique-local, link-local, multicast
    if (v6.startsWith("64:ff9b:") || v6.startsWith("2001:db8") || v6.startsWith("2002:")) return false;
    return true;
  }
  return false;
}

/** DNS lookup for http(s).request that only ever hands back public addresses. */
const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dns
    .lookup(hostname, { all: true })
    .then((addresses) => {
      const ok = addresses.filter((a) => isPublicAddress(a.address));
      if (!ok.length || ok.length !== addresses.length) {
        const error = Object.assign(new Error("private address"), { code: "EFUTELSPRIVATE" });
        return callback(error as NodeJS.ErrnoException, "", 4);
      }
      if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: typeof ok) => void)(null, ok);
      callback(null, ok[0].address, ok[0].family);
    })
    .catch((error) => callback(error, "", 4));
};

// ---------- fetching ----------

type Hop = {
  url: URL;
  status: number;
  headers: http.IncomingHttpHeaders;
  cert?: { validTo: Date; issuer: string; subjectAltNames: string; authorized: boolean; authError?: string };
};

/** One GET; reads only the headers, then hangs up. */
function requestOnce(url: URL): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*;q=0.8", "Accept-Encoding": "identity" },
        timeout: TIMEOUT_MS,
        // Look at a bad certificate instead of failing outright, so it can be reported.
        ...(url.protocol === "https:" ? { rejectUnauthorized: false, servername: url.hostname } : {}),
      },
      (res) => {
        let cert: Hop["cert"];
        if (url.protocol === "https:") {
          const socket = res.socket as TLSSocket;
          const peer = socket.getPeerCertificate?.();
          if (peer && peer.valid_to) {
            cert = {
              validTo: new Date(peer.valid_to),
              issuer: String(peer.issuer?.O ?? peer.issuer?.CN ?? ""),
              subjectAltNames: String(peer.subjectaltname ?? ""),
              authorized: socket.authorized,
              authError: socket.authorizationError ? String(socket.authorizationError) : undefined,
            };
          }
        }
        resolve({ url, status: res.statusCode ?? 0, headers: res.headers, cert });
        res.destroy();
      },
    );
    req.on("timeout", () => req.destroy(new ScanError("timeout")));
    req.on("error", (error) => {
      if (error instanceof ScanError) return reject(error);
      if ((error as NodeJS.ErrnoException).code === "EFUTELSPRIVATE") return reject(new ScanError("private"));
      reject(new ScanError("unreachable"));
    });
    req.end();
  });
}

/** Follows redirects by hand (each hop re-checked), up to MAX_REDIRECTS. */
async function follow(start: URL): Promise<Hop[]> {
  const hops: Hop[] = [];
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const hop = await requestOnce(url);
    hops.push(hop);
    const location = hop.headers.location;
    if (hop.status < 300 || hop.status >= 400 || !location) return hops;
    const next = new URL(location, url);
    if (next.protocol !== "https:" && next.protocol !== "http:") return hops;
    if (next.port && next.port !== "80" && next.port !== "443") return hops;
    url = next;
  }
  return hops;
}

// ---------- the checks ----------

const header = (headers: http.IncomingHttpHeaders, name: string) => {
  const value = headers[name];
  return Array.isArray(value) ? value.join(", ") : (value ?? "");
};

function siteDomain(host: string): string {
  // Good enough for email records: drop a leading "www."
  return host.replace(/^www\./, "");
}

async function txtRecords(name: string): Promise<string[]> {
  try {
    const records = await Promise.race([
      dns.resolveTxt(name),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
    ]);
    return records.map((parts) => parts.join(""));
  } catch {
    return [];
  }
}

export async function scanWebsite(input: string): Promise<ScanResult> {
  const target = normaliseTarget(input);
  const host = target.hostname;
  const checks: Check[] = [];

  // Make sure the name resolves to public addresses before anything else.
  try {
    const addresses = await dns.lookup(host, { all: true });
    if (!addresses.length) throw new ScanError("unreachable");
    if (addresses.some((a) => !isPublicAddress(a.address))) throw new ScanError("private");
  } catch (error) {
    if (error instanceof ScanError) throw error;
    throw new ScanError("unreachable");
  }

  const [httpsHops, httpHops, spf, dmarc] = await Promise.all([
    follow(target).catch((error: unknown) => error as ScanError),
    follow(new URL(`http://${host}/`)).catch(() => null),
    txtRecords(siteDomain(host)),
    txtRecords(`_dmarc.${siteDomain(host)}`),
  ]);

  // 1. HTTPS works
  let page: Hop | null = null;
  if (httpsHops instanceof Error) {
    if (httpsHops.code === "private") throw httpsHops;
    if (!httpHops) throw new ScanError(httpsHops.code === "timeout" ? "timeout" : "unreachable");
    checks.push({
      id: "https", group: "connection", status: "fail",
      title: "The site doesn’t open over HTTPS",
      detail: "Visitors’ passwords and messages can be read or changed on the way, and browsers mark the site “Not secure”.",
      fix: "Turn on HTTPS. Most hosts give a free certificate (Let’s Encrypt) in one click.",
    });
    page = httpHops[httpHops.length - 1];
  } else {
    page = httpsHops[httpsHops.length - 1];
    const endsOnHttp = page.url.protocol === "http:";
    checks.push(
      endsOnHttp
        ? {
            id: "https", group: "connection", status: "fail",
            title: "The site sends visitors to an insecure (HTTP) page",
            detail: "Even when opened with https://, the site redirects to http://, so traffic isn’t encrypted.",
            fix: "Remove the redirect to http:// and serve every page over HTTPS.",
          }
        : { id: "https", group: "connection", status: "pass", title: "The site opens over HTTPS", detail: "Traffic between visitors and the site is encrypted." },
    );

    // 2. Certificate
    const cert = httpsHops.find((h) => h.url.protocol === "https:" && h.cert)?.cert;
    if (cert) {
      const days = Math.floor((cert.validTo.getTime() - Date.now()) / 86_400_000);
      if (!cert.authorized) {
        checks.push({
          id: "certificate", group: "connection", status: "fail",
          title: "Browsers don’t trust the certificate",
          detail: "Visitors see a full-page security warning. ({reason})",
          fix: "Install a valid certificate for this exact name, including the full chain from your host.",
          vars: { reason: cert.authError ?? "unknown" },
        });
      } else if (days < 14) {
        checks.push({
          id: "certificate", group: "connection", status: days < 0 ? "fail" : "warn",
          title: "The certificate expires in {days} days",
          detail: "When it expires, browsers block the site with a security warning.",
          fix: "Renew it now, and turn on automatic renewal.",
          vars: { days: Math.max(days, 0) },
        });
      } else {
        checks.push({
          id: "certificate", group: "connection", status: "pass",
          title: "The certificate is valid",
          detail: "Issued by {issuer}, valid for {days} more days.",
          vars: { issuer: cert.issuer || "a trusted authority", days },
        });
      }
    }
  }

  // 3. HTTP → HTTPS redirect
  if (httpHops) {
    const last = httpHops[httpHops.length - 1];
    checks.push(
      last.url.protocol === "https:"
        ? { id: "redirect", group: "connection", status: "pass", title: "http:// sends visitors to https://", detail: "Anyone who types the address without https still gets the secure site." }
        : {
            id: "redirect", group: "connection", status: "warn",
            title: "http:// doesn’t send visitors to https://",
            detail: "People who type the address without https stay on the insecure version.",
            fix: "Add a permanent (301) redirect from http:// to https://.",
          },
    );
  }

  const h = page.headers;
  const onHttps = page.url.protocol === "https:";

  // 4. HSTS
  if (onHttps) {
    const hsts = header(h, "strict-transport-security");
    const maxAge = Number(hsts.match(/max-age=(\d+)/i)?.[1] ?? 0);
    checks.push(
      !hsts
        ? {
            id: "hsts", group: "headers", status: "warn",
            title: "Browsers aren’t told to always use HTTPS (HSTS)",
            detail: "On public Wi-Fi, someone can catch the first insecure request and redirect visitors to a fake page.",
            fix: "Send the header Strict-Transport-Security: max-age=31536000; includeSubDomains",
          }
        : maxAge < 15_552_000
          ? {
              id: "hsts", group: "headers", status: "warn",
              title: "HSTS is on, but only for a short time",
              detail: "It lasts {days} days; at least 180 days is recommended.",
              fix: "Raise max-age to 31536000 (one year).",
              vars: { days: Math.round(maxAge / 86400) },
            }
          : { id: "hsts", group: "headers", status: "pass", title: "Browsers are told to always use HTTPS (HSTS)", detail: "Visitors can’t be quietly moved to an insecure version." },
    );
  }

  // 5. CSP
  const csp = header(h, "content-security-policy");
  const cspHasScripts = /(default-src|script-src)/i.test(csp);
  checks.push(
    cspHasScripts
      ? /'unsafe-inline'/.test(csp.match(/script-src[^;]*/i)?.[0] ?? csp.match(/default-src[^;]*/i)?.[0] ?? "") && !/'nonce-|'strict-dynamic'/.test(csp)
        ? {
            id: "csp", group: "headers", status: "warn",
            title: "There’s a Content Security Policy, but it allows inline scripts",
            detail: "With 'unsafe-inline', an injected script can still run, which weakens the protection a lot.",
            fix: "Use nonces or hashes for your own scripts and remove 'unsafe-inline' from script-src.",
          }
        : { id: "csp", group: "headers", status: "pass", title: "A Content Security Policy limits which scripts can run", detail: "This makes injected scripts (XSS) much harder to use." }
      : {
          id: "csp", group: "headers", status: "warn",
          title: "No Content Security Policy for scripts",
          detail: "If an attacker manages to inject a script, nothing stops the browser from running it.",
          fix: "Add a Content-Security-Policy header with script-src (start in Report-Only mode to test).",
        },
  );

  // 6. Clickjacking
  const frameOk = /frame-ancestors/i.test(csp) || /^(deny|sameorigin)$/i.test(header(h, "x-frame-options").trim());
  checks.push(
    frameOk
      ? { id: "frames", group: "headers", status: "pass", title: "Other sites can’t embed this site in a frame", detail: "This blocks clickjacking, where a fake page tricks people into clicking your buttons." }
      : {
          id: "frames", group: "headers", status: "warn",
          title: "Other sites can embed this site in a frame",
          detail: "A fake page could show your site invisibly and trick visitors into clicking buttons (clickjacking).",
          fix: "Send Content-Security-Policy: frame-ancestors 'self' (or X-Frame-Options: DENY).",
        },
  );

  // 7. nosniff
  checks.push(
    /nosniff/i.test(header(h, "x-content-type-options"))
      ? { id: "nosniff", group: "headers", status: "pass", title: "Browsers won’t guess file types", detail: "X-Content-Type-Options: nosniff is set." }
      : {
          id: "nosniff", group: "headers", status: "warn",
          title: "Browsers may guess file types",
          detail: "An uploaded file could be treated as a script if the browser guesses its type.",
          fix: "Send X-Content-Type-Options: nosniff",
        },
  );

  // 8. Referrer-Policy
  const referrer = header(h, "referrer-policy").toLowerCase();
  checks.push(
    referrer && !/unsafe-url|no-referrer-when-downgrade/.test(referrer)
      ? { id: "referrer", group: "headers", status: "pass", title: "Page addresses aren’t leaked to other sites", detail: "Referrer-Policy is {policy}.", vars: { policy: referrer } }
      : {
          id: "referrer", group: "headers", status: "info",
          title: "No strict Referrer-Policy",
          detail: "Full page addresses (which can include private links) may be sent to other sites. Modern browsers are fairly safe by default.",
          fix: "Send Referrer-Policy: strict-origin-when-cross-origin",
        },
  );

  // 9. Version leaks
  const leaks = [header(h, "server"), header(h, "x-powered-by"), header(h, "x-aspnet-version"), header(h, "x-generator")]
    .filter((v) => /\d/.test(v))
    .join(", ");
  checks.push(
    leaks
      ? {
          id: "versions", group: "headers", status: "warn",
          title: "The server shows its software versions",
          detail: "It announces {versions}. Attackers use this to look up known holes in that exact version.",
          fix: "Hide version numbers (for example server_tokens off in nginx, expose_php = Off in PHP).",
          vars: { versions: leaks.slice(0, 120) },
        }
      : { id: "versions", group: "headers", status: "pass", title: "No software versions shown", detail: "The server doesn’t announce what it runs or which version." },
  );

  // 10. Cookies
  const cookies = (Array.isArray(h["set-cookie"]) ? h["set-cookie"] : []).slice(0, 20);
  if (cookies.length) {
    const weak = cookies.filter((c) => (onHttps && !/;\s*secure/i.test(c)) || !/;\s*samesite=/i.test(c));
    const names = weak.map((c) => c.split("=")[0].trim()).slice(0, 4).join(", ");
    checks.push(
      weak.length
        ? {
            id: "cookies", group: "cookies", status: "warn",
            title: "{count} cookie(s) are missing safety flags",
            detail: "{names} should be marked Secure (HTTPS only) and SameSite (not sent from other sites).",
            fix: "Set cookies with Secure; SameSite=Lax (and HttpOnly for sign-in cookies).",
            vars: { count: weak.length, names },
          }
        : { id: "cookies", group: "cookies", status: "pass", title: "Cookies are set safely", detail: "They’re limited to HTTPS and aren’t sent from other sites." },
    );
  } else {
    checks.push({ id: "cookies", group: "cookies", status: "info", title: "No cookies on the first page", detail: "Nothing to check here; sign-in pages may set their own." });
  }

  // 11. Email spoofing (SPF, DMARC)
  const domain = siteDomain(host);
  const hasSpf = spf.some((r) => /^v=spf1/i.test(r));
  const dmarcRecord = dmarc.find((r) => /^v=DMARC1/i.test(r)) ?? "";
  const dmarcPolicy = dmarcRecord.match(/;\s*p=(\w+)/i)?.[1]?.toLowerCase() ?? "";
  checks.push(
    hasSpf
      ? { id: "spf", group: "email", status: "pass", title: "SPF lists who may send email for {domain}", detail: "Receivers can tell real mail from fakes.", vars: { domain } }
      : {
          id: "spf", group: "email", status: "warn",
          title: "No SPF record for {domain}",
          detail: "Anyone can send email that looks like it comes from your domain, and real mail is more likely to land in spam.",
          fix: "Add a TXT record starting with v=spf1 that lists your email provider (your provider’s help page shows the exact line).",
          vars: { domain },
        },
  );
  checks.push(
    !dmarcRecord
      ? {
          id: "dmarc", group: "email", status: "warn",
          title: "No DMARC record for {domain}",
          detail: "Without DMARC, fake emails in your name (phishing) usually still get delivered.",
          fix: "Add a TXT record at _dmarc.{domain}: v=DMARC1; p=quarantine; rua=mailto:you@{domain}",
          vars: { domain },
        }
      : dmarcPolicy === "none"
        ? {
            id: "dmarc", group: "email", status: "info",
            title: "DMARC is only watching (p=none)",
            detail: "Fake emails in your name are reported but still delivered.",
            fix: "Once reports look clean, change p=none to p=quarantine, then p=reject.",
          }
        : { id: "dmarc", group: "email", status: "pass", title: "DMARC tells receivers to block fake email", detail: "Policy: {policy}.", vars: { policy: dmarcPolicy || "set" } },
  );

  // Score: each check is worth points; warnings cost half, failures all of them. Info is free.
  const weight: Record<string, number> = { https: 25, certificate: 15, redirect: 8, hsts: 8, csp: 10, frames: 6, nosniff: 4, versions: 4, cookies: 6, spf: 7, dmarc: 7 };
  let possible = 0;
  let earned = 0;
  for (const check of checks) {
    const w = weight[check.id] ?? 0;
    if (check.status === "info") continue;
    possible += w;
    earned += check.status === "pass" ? w : check.status === "warn" ? w / 2 : 0;
  }
  const score = possible ? Math.round((earned / possible) * 100) : 0;
  const hardFail = checks.some((c) => c.status === "fail" && (c.id === "https" || c.id === "certificate"));
  const grade: ScanResult["grade"] = hardFail ? "F" : score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

  return { host, finalUrl: page.url.href, scannedAt: new Date().toISOString(), score, grade, checks };
}
