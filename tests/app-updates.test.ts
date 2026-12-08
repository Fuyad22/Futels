import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// public/downloads/apps.json is what the Futels Android apps read to offer an update. It is built by
// scripts/app-manifest.mjs from the real APK files, and this test makes sure it still matches them:
// if you replace an APK, run `node scripts/app-manifest.mjs` and commit the new apps.json.
type Apk = { file: string; size: number; sha256: string; versionCode: number };
type App = { name: string; versionName: string; minSdk: number; apks: Apk[]; notes?: { en?: string; bn?: string } };
const manifest = JSON.parse(readFileSync(join("public", "downloads", "apps.json"), "utf8")) as { schema: number; apps: Record<string, App> };

describe("apps.json (the in-app updater's list)", () => {
  it("uses the schema the apps understand", () => {
    expect(manifest.schema).toBe(1);
    expect(Object.keys(manifest.apps).length).toBeGreaterThan(0);
  });

  it("describes every app completely", () => {
    for (const [packageName, app] of Object.entries(manifest.apps)) {
      expect(packageName, "an Android package name").toMatch(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/);
      expect(app.name).toBeTruthy();
      expect(app.versionName).toMatch(/^\d+\.\d+\.\d+/);
      expect(Number.isInteger(app.minSdk) && app.minSdk >= 21).toBe(true);
      expect(app.apks.length).toBeGreaterThan(0);
      // "what's new" is written in both languages, or not at all
      if (app.notes) {
        expect(app.notes.en?.trim(), packageName).toBeTruthy();
        expect(app.notes.bn?.trim(), packageName).toBeTruthy();
      }
    }
  });

  it("matches the APK files that are actually on the site", () => {
    for (const [packageName, app] of Object.entries(manifest.apps)) {
      for (const apk of app.apks) {
        expect(apk.file, packageName).toMatch(/^\/updates\/[A-Za-z0-9._-]+\.apk$/);
        const path = join("apk", apk.file.replace("/updates/", ""));
        expect(existsSync(path), `${apk.file} is missing`).toBe(true);
        expect(statSync(path).size, `${apk.file}: size changed, rerun scripts/app-manifest.mjs`).toBe(apk.size);
        const sha = createHash("sha256").update(readFileSync(path)).digest("hex");
        expect(sha, `${apk.file}: file changed, rerun scripts/app-manifest.mjs`).toBe(apk.sha256);
        expect(Number.isInteger(apk.versionCode) && apk.versionCode > 0).toBe(true);
      }
    }
  });
});
