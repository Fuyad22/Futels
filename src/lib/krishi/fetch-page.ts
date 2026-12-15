import "server-only";
import { X509Certificate } from "node:crypto";
import https from "node:https";
import tls from "node:tls";

// Reads a public web page over https, still checking its certificate, when the server leaves its intermediate
// certificate out. dam.gov.bd does this: browsers fill the gap themselves (they download the missing certificate
// from the address the server's own certificate names, its "CA Issuers" entry), but Node refuses with
// UNABLE_TO_VERIFY_LEAF_SIGNATURE. This does the same as a browser: on that error it downloads the named certificate,
// accepts it only if a trusted root (Node's built-in list) signed it, and retries with it. Nothing is ever read from
// a server whose certificate doesn't check out.

const MISSING_ISSUER = new Set(["UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY"]);
const MAX_BYTES = 4 * 1024 * 1024;

export interface FetchPageOptions {
  timeoutMs?: number;
  headers?: Record<string, string>;
  /** Trusted roots, PEM (default: Node's built-in list). For tests. */
  roots?: readonly string[];
}

/** Intermediate certificates found for each host, so the download happens once per server instance. */
const found = new Map<string, string>();

function get(url: URL, ca: readonly string[] | undefined, opts: FetchPageOptions, redirects = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { ca: ca ? [...ca] : undefined, headers: opts.headers, timeout: opts.timeoutMs ?? 12_000 },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location && redirects > 0) {
          res.resume();
          const next = new URL(res.headers.location, url);
          if (next.protocol !== "https:" || next.host !== url.host) return reject(new Error(`redirect to ${next.host}`));
          return resolve(get(next, ca, opts, redirects - 1));
        }
        if (status !== 200) {
          res.resume();
          return reject(new Error(`status ${status}`));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) req.destroy(new Error("page too large"));
          else chunks.push(c);
        });
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

/** The "CA Issuers" address the server's own certificate names (read without trusting the connection). */
function issuerAddress(url: URL, timeoutMs: number): Promise<string | null> {
  return new Promise((resolve) => {
    const socket = tls.connect({ host: url.hostname, port: Number(url.port) || 443, servername: url.hostname, rejectUnauthorized: false });
    const done = (v: string | null) => {
      socket.destroy();
      resolve(v);
    };
    socket.setTimeout(timeoutMs, () => done(null));
    socket.on("error", () => done(null));
    socket.on("secureConnect", () => {
      const aia = socket.getPeerCertificate().infoAccess?.["CA Issuers - URI"];
      done(aia?.find((u) => /^https?:\/\//.test(u)) ?? null);
    });
  });
}

/** Downloads a certificate (DER or PEM) and returns it as PEM, only if one of [roots] signed it and it's in date. */
async function trustedIntermediate(address: string, roots: readonly string[], timeoutMs: number): Promise<string | null> {
  const res = await fetch(address, { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) return null;
  const cert = new X509Certificate(Buffer.from(await res.arrayBuffer()));
  const now = Date.now();
  if (!cert.ca || now < Date.parse(cert.validFrom) || now > Date.parse(cert.validTo)) return null;
  for (const pem of roots) {
    const root = new X509Certificate(pem);
    if (cert.checkIssued(root) && cert.verify(root.publicKey)) return cert.toString();
  }
  return null;
}

/** The page's text. Throws when it can't be read (with the TLS error code when the certificate is the problem). */
export async function fetchPage(address: string, opts: FetchPageOptions = {}): Promise<string> {
  const url = new URL(address);
  const roots = opts.roots ?? tls.rootCertificates;
  const timeoutMs = opts.timeoutMs ?? 12_000;
  const known = found.get(url.host);
  if (known) return get(url, [...roots, known], opts);
  try {
    return await get(url, opts.roots ? roots : undefined, opts);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (!code || !MISSING_ISSUER.has(code)) throw e;
    const aia = await issuerAddress(url, timeoutMs);
    const intermediate = aia ? await trustedIntermediate(aia, roots, timeoutMs).catch(() => null) : null;
    if (!intermediate) throw e;
    const text = await get(url, [...roots, intermediate], opts);
    found.set(url.host, intermediate);
    return text;
  }
}
