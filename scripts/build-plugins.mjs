// Builds the Futels plugins into public/plugins (served at www.futels.com/plugins/…):
//   futels-shield-chrome.zip   the Chrome extension (plugins/chrome + the Shield checker + the climate code + icons + font)
//   futels-wordpress.zip       the WordPress plugin (plugins/wordpress/futels)
// Run after changing either plugin, src/lib/shield-engine.ts or src/lib/climate:  node scripts/build-plugins.mjs
// The extension's checker is src/lib/shield-engine.ts with its types removed, so the extension, the API and the AI
// connector always use the same rules.

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "plugins");
const stage = join(tmpdir(), `futels-plugins-${process.pid}`);
mkdirSync(out, { recursive: true });

const js = (file) => stripTypeScriptTypes(readFileSync(join(root, file), "utf8"));
/** Loads a TypeScript file that has no imports, as a module. */
const load = async (file) => import(`data:text/javascript;base64,${Buffer.from(js(file)).toString("base64")}`);

function zip(folder, file) {
  rmSync(file, { force: true });
  // PowerShell's Compress-Archive writes "\" in names on old versions; .NET's ZipFile with forward slashes is safe everywhere.
  execFileSync("powershell", [
    "-NoProfile", "-Command",
    `Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem;
     $zip = [System.IO.Compression.ZipFile]::Open('${file}', 'Create');
     Get-ChildItem -LiteralPath '${folder}' -Recurse -File | ForEach-Object {
       $name = $_.FullName.Substring('${folder}'.Length + 1).Replace('\\', '/');
       [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name, 'Optimal') | Out-Null };
     $zip.Dispose()`,
  ]);
}

// ---------- Chrome extension ----------
const chrome = join(stage, "futels-shield-chrome");
cpSync(join(root, "plugins", "chrome"), chrome, { recursive: true });
writeFileSync(join(chrome, "engine.js"), `// Built from src/lib/shield-engine.ts by scripts/build-plugins.mjs. Don't edit here.\n${js("src/lib/shield-engine.ts")}`);

// The website's own code for the weather "right now", the list of unions and finding the person's place.
mkdirSync(join(chrome, "climate"));
for (const file of ["climate/districts", "climate/locate", "climate/now", "climate/place-list", "climate/place-names", "climate/place-search", "live"]) {
  const name = file.split("/").pop();
  writeFileSync(join(chrome, "climate", `${name}.js`), `// Built from src/lib/${file}.ts by scripts/build-plugins.mjs. Don't edit here.\n${js(`src/lib/${file}.ts`).replace(/ from "\.\/([a-z-]+)"/g, ' from "./$1.js"')}`);
}

const { CLIMATE_COPY } = await load("src/lib/climate/copy.ts");
// Taken as a function, not cut out of the source text: a text search broke on Windows line endings and shipped a
// data.js without it.
const { conditionOf } = await load("src/lib/climate/sky.ts");
writeFileSync(
  join(chrome, "data.js"),
  `// Built from src/lib/climate by scripts/build-plugins.mjs. Don't edit here.\n` +
    `export const CONDITIONS = ${JSON.stringify({ en: CLIMATE_COPY.en.conditions, bn: CLIMATE_COPY.bn.conditions })};\n` +
    `export const PLACE_WORDS = ${JSON.stringify({ en: CLIMATE_COPY.en.place, bn: CLIMATE_COPY.bn.place })};\n` +
    `export ${conditionOf.toString()}\n`,
);
// The extension's pages import from these by name; one missing name stops the whole popup, so fail the build instead.
writeFileSync(join(stage, "package.json"), '{ "type": "module" }'); // for Node, outside the extension's folder
for (const page of ["popup.js", "background.js"]) {
  for (const [, names, file] of readFileSync(join(chrome, page), "utf8").matchAll(/^import \{([^}]+)\} from "\.\/([^"]+)"/gm)) {
    const mod = await import(pathToFileURL(join(chrome, file)).href);
    const missing = names.split(",").map((name) => name.trim()).filter((name) => name && !(name in mod));
    if (missing.length) throw new Error(`${file} is missing ${missing.join(", ")}`);
  }
}
mkdirSync(join(chrome, "icons"), { recursive: true });
const svg = readFileSync(join(root, "public", "icons", "products", "futels-shield.svg"));
for (const size of [16, 32, 48, 128]) await sharp(svg, { density: 384 }).resize(size, size).png().toFile(join(chrome, "icons", `${size}.png`));
mkdirSync(join(chrome, "fonts"), { recursive: true });
cpSync(join(root, "src", "fonts", "tiro-bangla-bengali.woff2"), join(chrome, "fonts", "tiro-bangla.woff2"));
cpSync(join(root, "src", "fonts", "TiroBangla-OFL.txt"), join(chrome, "fonts", "TiroBangla-OFL.txt"));
zip(chrome, join(out, "futels-shield-chrome.zip"));

// ---------- WordPress ----------
const wp = join(stage, "wordpress");
cpSync(join(root, "plugins", "wordpress"), wp, { recursive: true });
zip(wp, join(out, "futels-wordpress.zip"));

// The unpacked extension stays in the temp folder for "Load unpacked" testing.
console.log(`Built ${join(out, "futels-shield-chrome.zip")} and futels-wordpress.zip\nUnpacked extension: ${chrome}`);
