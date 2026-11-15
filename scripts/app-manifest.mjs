// Builds public/downloads/apps.json: the file every Futels Android app reads to find out whether a
// newer version is published (see C:\Users\fuyad\Projects\futels_updater).
//
// Everything about a file (package name, version number, minimum Android, processor types, size,
// SHA-256) is read from the APK itself, so apps.json cannot disagree with the files on the site.
// What you write by hand is scripts/app-releases.json: which files belong to which app, and the
// "what's new" text.
//
//   node scripts/app-manifest.mjs           write public/downloads/apps.json
//   node scripts/app-manifest.mjs --check   fail if the file on disk is out of date (no writing)
//
// Needs aapt2 from the Android SDK (build-tools). It looks in $AAPT2, then $ANDROID_HOME, then the
// usual Windows location. Run it, and commit apps.json, every time an APK in apk/ changes.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
// The two environment variables are only for tests (a fake website folder); normally leave them unset.
// The APK files live in /apk (not public: they are served through /downloads, which needs a login, and /updates,
// which only the apps' own Update button uses). apps.json stays in public/downloads.
const downloads = process.env.APP_DOWNLOADS_DIR ?? join(root, "public", "downloads");
const apkDir = process.env.APP_APK_DIR ?? process.env.APP_DOWNLOADS_DIR ?? join(root, "apk");
const output = join(downloads, "apps.json");
const releases = JSON.parse(readFileSync(process.env.APP_RELEASES_FILE ?? join(root, "scripts", "app-releases.json"), "utf8"));

function findAapt2() {
  if (process.env.AAPT2 && existsSync(process.env.AAPT2)) return process.env.AAPT2;
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(process.env.LOCALAPPDATA || "", "Android", "Sdk");
  const tools = join(sdk, "build-tools");
  if (existsSync(tools)) {
    const newest = readdirSync(tools).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).reverse();
    for (const version of newest) {
      for (const name of ["aapt2.exe", "aapt2"]) {
        const path = join(tools, version, name);
        if (existsSync(path)) return path;
      }
    }
  }
  throw new Error("aapt2 not found. Install Android SDK build-tools or set AAPT2 to its path.");
}

const aapt2 = findAapt2();

function badging(path) {
  const text = execFileSync(aapt2, ["dump", "badging", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const pkg = text.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'/m);
  if (!pkg) throw new Error(`Cannot read the package line of ${path}`);
  const minSdk = text.match(/^minSdkVersion:'(\d+)'/m) ?? text.match(/^sdkVersion:'(\d+)'/m);
  const native = text.match(/^native-code: (.+)$/m);
  return {
    packageName: pkg[1],
    versionCode: Number(pkg[2]),
    versionName: pkg[3],
    minSdk: minSdk ? Number(minSdk[1]) : 1,
    abis: native ? [...native[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [],
  };
}

const apps = {};
for (const [packageName, release] of Object.entries(releases).sort(([a], [b]) => a.localeCompare(b))) {
  const apks = [];
  let versionName;
  let minSdk = 1;
  for (const file of release.files) {
    const path = join(apkDir, file);
    if (!existsSync(path)) throw new Error(`${packageName}: ${file} is not in apk/`);
    const info = badging(path);
    if (info.packageName !== packageName) throw new Error(`${file} is ${info.packageName}, not ${packageName}`);
    if (versionName && versionName !== info.versionName) throw new Error(`${packageName}: its files are different versions (${versionName} and ${info.versionName})`);
    versionName = info.versionName;
    minSdk = Math.max(minSdk, info.minSdk);
    const bytes = readFileSync(path);
    apks.push({
      file: `/updates/${file}`,
      versionCode: info.versionCode,
      size: statSync(path).size,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      abis: info.abis,
    });
  }
  apps[packageName] = {
    name: release.name,
    versionName,
    minSdk,
    ...(release.page ? { page: release.page } : {}),
    ...(release.notes ? { notes: release.notes } : {}),
    apks,
  };
}

const text = `${JSON.stringify({ schema: 1, apps }, null, 2)}\n`;
if (process.argv.includes("--check")) {
  // Git on Windows may turn line endings into CRLF; the content is what matters
  const current = existsSync(output) ? readFileSync(output, "utf8").replace(/\r\n/g, "\n") : "";
  if (current !== text) {
    console.error("public/downloads/apps.json is out of date. Run: node scripts/app-manifest.mjs");
    process.exit(1);
  }
  console.log("apps.json is up to date.");
} else {
  writeFileSync(output, text);
  for (const [packageName, app] of Object.entries(apps)) {
    console.log(`${app.name} (${packageName}) ${app.versionName}: ${app.apks.map((a) => `${a.file} code ${a.versionCode}`).join(", ")}`);
  }
}
