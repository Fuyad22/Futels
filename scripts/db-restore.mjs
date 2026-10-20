// Restores a backup made by scripts/db-backup.mjs.
//
//   node scripts/db-restore.mjs <backup file> --list
//       Shows what's in a backup (no database needed).
//   FUTELS_RESTORE_URI=mongodb+srv://... node scripts/db-restore.mjs <backup file> --db futels-restored
//       Restores into an empty database.
//
// Restoring takes its own variable (not MONGODB_URI or FUTELS_BACKUP_URI) so a restore can't hit
// production by accident. It refuses to write into collections that already have documents unless
// --drop is given, which deletes those collections first.
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { createGunzip } from "node:zlib";
import { BSON, MongoClient } from "mongodb";
import { FORMAT, readCounts } from "./db-backup.mjs";

const { EJSON } = BSON;
const BATCH = 500;

export async function restore({ uri, dbName, file, drop = false }) {
  const { header, counts } = await readCounts(file);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db(dbName);
    const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
    const busy = [];
    for (const name of header.collections) {
      if (existing.has(name) && (await db.collection(name).estimatedDocumentCount()) > 0) busy.push(name);
    }
    if (busy.length && !drop) {
      throw new Error(`${dbName} already has data in ${busy.join(", ")}. Restore into an empty database, or pass --drop to replace those collections.`);
    }
    for (const name of header.collections) if (existing.has(name)) await db.collection(name).drop();

    const restored = {};
    let batch = [];
    let current = null;
    const flush = async () => {
      if (batch.length) await db.collection(current).insertMany(batch, { ordered: true });
      restored[current] = (restored[current] ?? 0) + batch.length;
      batch = [];
    };
    const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
    let seenHeader = false;
    for await (const line of rl) {
      if (!line) continue;
      const entry = EJSON.parse(line, { relaxed: false });
      if (!seenHeader) {
        if (entry.format !== FORMAT) throw new Error(`${file} isn't a Futels backup`);
        seenHeader = true;
      } else if (entry.collection !== undefined) {
        if (current) await flush();
        current = entry.collection;
        restored[current] = 0;
        await db.createCollection(current, entry.options);
        for (const { key, v, ns, ...options } of entry.indexes) await db.collection(current).createIndex(key, options);
      } else {
        batch.push(entry.d);
        if (batch.length >= BATCH) await flush();
      }
    }
    if (current) await flush();

    const mismatched = Object.keys(counts).filter((name) => restored[name] !== counts[name]);
    if (mismatched.length) throw new Error(`restored counts differ from the backup for ${mismatched.join(", ")}`);
    return { header, restored };
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  const flag = (name) => process.argv.includes(`--${name}`);
  const value = (name) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  if (!file || file.startsWith("--")) {
    console.error("Usage: node scripts/db-restore.mjs <backup file> --list\n       FUTELS_RESTORE_URI=<uri> node scripts/db-restore.mjs <backup file> --db <name> [--drop]");
    process.exit(2);
  }
  try {
    if (flag("list")) {
      const { header, counts } = await readCounts(file);
      console.log(`Backup of "${header.db}" from ${header.createdAt}`);
      for (const [name, count] of Object.entries(counts)) console.log(`  ${name}: ${count}`);
    } else {
      const uri = process.env.FUTELS_RESTORE_URI;
      const dbName = value("db");
      if (!uri || !dbName) {
        console.error("Set FUTELS_RESTORE_URI and pass --db <name> (use a new name, e.g. futels-restored, to restore safely).");
        process.exit(2);
      }
      const { header, restored } = await restore({ uri, dbName, file, drop: flag("drop") });
      console.log(`Restored backup of "${header.db}" (${header.createdAt}) into "${dbName}":`);
      for (const [name, count] of Object.entries(restored)) console.log(`  ${name}: ${count}`);
    }
  } catch (error) {
    console.error(`Restore FAILED: ${error.message}`);
    process.exit(1);
  }
}
