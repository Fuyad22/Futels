import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fetchPage } from "@/lib/krishi/fetch-page";

// A server that, like dam.gov.bd, sends only its own certificate and leaves the intermediate out. Its certificate
// names where the intermediate can be downloaded ("CA Issuers"); fetchPage must fetch it, check a trusted root signed
// it, and read the page. Certificates are made with openssl for each run.

const dir = mkdtempSync(join(tmpdir(), "krishi-tls-"));
const ssl = (...args: string[]) => execFileSync("openssl", args, { cwd: dir, stdio: "pipe" });
const file = (name: string) => readFileSync(join(dir, name));

function makeCa(name: string, subject: string, signer?: string) {
  ssl("req", "-new", "-newkey", "rsa:2048", "-nodes", "-keyout", `${name}.key`, "-out", `${name}.csr`, "-subj", subject);
  writeFileSync(join(dir, `${name}.ext`), "basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\n");
  const sign = signer ? ["-CA", `${signer}.pem`, "-CAkey", `${signer}.key`, "-CAcreateserial"] : ["-key", `${name}.key`];
  ssl("x509", "-req", "-in", `${name}.csr`, ...sign, "-days", "30", "-extfile", `${name}.ext`, "-out", `${name}.pem`,
    ...(signer ? [] : ["-signkey", `${name}.key`]));
}

function makeLeaf(name: string, signer: string, aia?: string) {
  ssl("req", "-new", "-newkey", "rsa:2048", "-nodes", "-keyout", `${name}.key`, "-out", `${name}.csr`, "-subj", "/CN=localhost");
  const ext = ["basicConstraints=CA:FALSE", "subjectAltName=DNS:localhost", "extendedKeyUsage=serverAuth"];
  if (aia) ext.push(`authorityInfoAccess=caIssuers;URI:${aia}`);
  writeFileSync(join(dir, `${name}.ext`), ext.join("\n") + "\n");
  ssl("x509", "-req", "-in", `${name}.csr`, "-CA", `${signer}.pem`, "-CAkey", `${signer}.key`, "-CAcreateserial", "-days", "30",
    "-extfile", `${name}.ext`, "-out", `${name}.pem`);
}

let certServer: http.Server;
let issuers = "";
const pages: https.Server[] = [];

async function page(leaf: string): Promise<string> {
  const server = https.createServer({ key: file(`${leaf}.key`), cert: file(`${leaf}.pem`) }, (_req, res) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end("<p>ঢাকা মহানগরীর আজকের বাজারদর</p>");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  pages.push(server);
  return `https://localhost:${(server.address() as AddressInfo).port}/`;
}

beforeAll(async () => {
  certServer = http.createServer((req, res) => {
    const name = req.url?.slice(1);
    if (name !== "inter.der" && name !== "rogue.der") return res.writeHead(404).end();
    res.writeHead(200, { "content-type": "application/pkix-cert" }).end(file(name));
  });
  await new Promise<void>((r) => certServer.listen(0, "127.0.0.1", r));
  issuers = `http://127.0.0.1:${(certServer.address() as AddressInfo).port}`;

  makeCa("root", "/CN=Test Root");
  makeCa("inter", "/CN=Test Intermediate", "root");
  makeCa("otherroot", "/CN=Untrusted Root");
  makeCa("rogue", "/CN=Test Intermediate", "otherroot");
  ssl("x509", "-in", "inter.pem", "-outform", "DER", "-out", "inter.der");
  ssl("x509", "-in", "rogue.pem", "-outform", "DER", "-out", "rogue.der");
  makeLeaf("good", "inter", `${issuers}/inter.der`);
  makeLeaf("noaia", "inter");
  makeLeaf("roguechain", "rogue", `${issuers}/rogue.der`);
}, 60_000);

afterAll(() => {
  certServer?.close();
  for (const s of pages) s.close();
});

describe("fetchPage", () => {
  it("fills in a missing intermediate from the server's own certificate, when a trusted root signed it", async () => {
    const url = await page("good");
    const roots = [file("root.pem").toString()];
    expect(await fetchPage(url, { roots })).toContain("বাজারদর");
  });

  it("still refuses when the certificate names no place to get its issuer", async () => {
    const url = await page("noaia");
    await expect(fetchPage(url, { roots: [file("root.pem").toString()] })).rejects.toMatchObject({
      code: "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    });
  });

  it("refuses an intermediate that no trusted root signed", async () => {
    const url = await page("roguechain");
    await expect(fetchPage(url, { roots: [file("root.pem").toString()] })).rejects.toMatchObject({
      code: "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    });
  });
});
