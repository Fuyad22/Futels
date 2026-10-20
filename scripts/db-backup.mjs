// Backs up the Futels MongoDB database to one gzipped file, e.g. for a weekly copy in Google Drive.
//
//   FUTELS_BACKUP_URI=mongodb+srv://... node scripts/db-backup.mjs --out "G:\My Drive\backups\futels-mongodb"
//
// Options: --db <name> (default MONGODB_DB or "futels"), --keep <n> old backups to keep (default 12).
// The file is newline-delimited canonical Extended JSON, so dates, ObjectIds and other BSON types
// survive a restore exactly (scripts/db-restore.mjs). It's written as .partial, re-read and
// counted, and only then renamed, so a half-written backup never looks like a good one.
import { createReadStream, createWriteStream, mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { createGunzip, createGzip } from "node:zlib";
import { BSON, MongoClient } from "mongodb";

const { EJSON } = BSON;
export const FORMAT = "futels-mongodb-backup";
const NAME = /^futels-.+-\d{4}-\d{2}-\d{2}_\d{4}\.ndjson\.gz$/;

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function stamp(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}_${p(date.getHours())}${p(date.getMinutes())}`;
}

/** Lines of the backup: a header, then per collection its indexes and documents. */
async function* lines(db, collections, createdAt) {
  yield { format: FORMAT, version: 1, db: db.databaseName, createdAt, collections: collections.map((c) => c.name) };
  for (const { name, options } of collections) {
    const collection = db.collection(name);
    const indexes = (await collection.indexes()).filter((index) => index.name !== "_id_");
    yield { collection: name, options: options ?? {}, indexes };
    for await (const doc of collection.find({}, { batchSize: 1000 })) yield { c: name, d: doc };
  }
}

/** Counts documents per collection in a backup file (also used to verify a backup after writing it). */
export async function readCounts(file) {
  const counts = {};
  let header = null;
  const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line) continue;
    const entry = EJSON.parse(line, { relaxed: false });
    if (!header) {
      if (entry.format !== FORMAT) throw new Error(`${file} isn't a Futels backup`);
      header = entry;
      for (const name of entry.collections) counts[name] = 0;
    } else if (entry.c !== undefined) {
      counts[entry.c] += 1;
    }
  }
  if (!header) throw new Error(`${file} is empty`);
  return { header, counts };
}

export async function backup({ uri, dbName, outDir, keep = 12, now = new Date() }) {
  mkdirSync(outDir, { recursive: true });
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db(dbName);
    const collections = (await db.listCollections({ type: "collection" }).toArray())
      .filter((c) => !c.name.startsWith("system."))
      .sort((a, b) => a.name.localeCompare(b.name));
    const expected = {};
    for (const { name } of collections) expected[name] = await db.collection(name).countDocuments();

    const file = join(outDir, `futels-${dbName}-${stamp(now)}.ndjson.gz`);
    const partial = `${file}.partial`;
    const text = Readable.from((async function* () {
      for await (const entry of lines(db, collections, now.toISOString())) yield EJSON.stringify(entry, { relaxed: false }) + "\n";
    })());
    await pipeline(text, createGzip({ level: 9 }), createWriteStream(partial));

    // Verify before keeping it. Counts can only differ if the database changed during the
    // backup, which is fine to report but worth knowing.
    const { counts } = await readCounts(partial);
    const changed = Object.keys(expected).filter((name) => counts[name] !== expected[name]);
    renameSync(partial, file);

    const old = readdirSync(outDir).filter((n) => NAME.test(n) && n.includes(`futels-${dbName}-`)).sort().reverse();
    const removed = [];
    for (const name of old.slice(keep)) {
      unlinkSync(join(outDir, name));
      removed.push(name);
    }
    return { file, bytes: statSync(file).size, counts, changed, removed };
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const uri = process.env.FUTELS_BACKUP_URI;
  const outDir = arg("out");
  if (!uri || !outDir) {
    console.error("Usage: FUTELS_BACKUP_URI=<connection string> node scripts/db-backup.mjs --out <folder> [--db futels] [--keep 12]");
    process.exit(2);
  }
  const dbName = arg("db", process.env.MONGODB_DB || "futels");
  const keep = Number(arg("keep", "12"));
  try {
    const result = await backup({ uri, dbName, outDir, keep });
    const total = Object.values(result.counts).reduce((a, b) => a + b, 0);
    console.log(`[${new Date().toISOString()}] Backed up ${dbName}: ${total} documents in ${Object.keys(result.counts).length} collections, ${(result.bytes / 1024).toFixed(1)} KB`);
    console.log(`  ${result.file}`);
    for (const [name, count] of Object.entries(result.counts)) console.log(`  ${name}: ${count}`);
    if (result.changed.length) console.log(`  note: ${result.changed.join(", ")} changed while backing up`);
    if (result.removed.length) console.log(`  removed ${result.removed.length} old backup(s): ${result.removed.join(", ")}`);
  } catch (error) {
    // Never print the connection string: the driver's message doesn't include the password.
    console.error(`[${new Date().toISOString()}] Backup FAILED: ${error.message}`);
    process.exit(1);
  }
}
