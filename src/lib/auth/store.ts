import "server-only";
import type { Collection } from "mongodb";
import { getDb, isDatabaseConfigured } from "../mongodb";
import { canSendEmail } from "../email";

// Users, sessions and one-time email tokens. MongoDB when MONGODB_URI is set
// (collections `users`, `sessions`, `email_tokens`); during local development
// without a database, an in-memory store so the flows can still be tried.
// Production never uses the memory store: accounts stay off until the database
// and email are configured (see accountsStatus).

export type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  emailVerifiedAt: Date | null;
  mfa: {
    enabled: boolean;
    /** AES-GCM sealed authenticator secret (see crypto.encrypt). */
    secret: string | null;
    /** Secret waiting for its first code during setup. */
    pendingSecret: string | null;
    /** sha256 of each unused backup code. */
    backupCodes: string[];
    /** Last accepted 30-second step, so a code can't be used twice. */
    lastStep: number;
  };
  createdAt: Date;
  updatedAt: Date;
};

export type Session = { tokenHash: string; userId: string; createdAt: Date; expiresAt: Date };
export type EmailToken = {
  tokenHash: string;
  userId: string;
  purpose: "verify-email" | "reset-password" | "change-email";
  /** For "change-email": the address being confirmed. */
  newEmail?: string;
  createdAt: Date;
  expiresAt: Date;
};

export function accountsStatus(): { available: true } | { available: false; reason: string } {
  if (process.env.NODE_ENV !== "production") return { available: true };
  if (!isDatabaseConfigured()) return { available: false, reason: "database" };
  if (!canSendEmail()) return { available: false, reason: "email" };
  return { available: true };
}

const usingMemory = () => !isDatabaseConfigured();

// ---------- in-memory (development only)
type Memory = { users: Map<string, User>; sessions: Map<string, Session>; tokens: Map<string, EmailToken> };
const globalForAuth = globalThis as typeof globalThis & { futelsAuthMemory?: Memory };
function memory(): Memory {
  if (process.env.NODE_ENV === "production") throw new Error("In-memory accounts are disabled in production.");
  globalForAuth.futelsAuthMemory ??= { users: new Map(), sessions: new Map(), tokens: new Map() };
  return globalForAuth.futelsAuthMemory;
}

// ---------- MongoDB
let indexesReady: Promise<unknown> | null = null;
async function collections(): Promise<{
  users: Collection<User>;
  sessions: Collection<Session>;
  tokens: Collection<EmailToken>;
}> {
  const db = await getDb();
  const users = db.collection<User>("users");
  const sessions = db.collection<Session>("sessions");
  const tokens = db.collection<EmailToken>("email_tokens");
  indexesReady ??= Promise.all([
    users.createIndex({ id: 1 }, { unique: true }),
    users.createIndex({ email: 1 }, { unique: true }),
    sessions.createIndex({ tokenHash: 1 }, { unique: true }),
    sessions.createIndex({ userId: 1 }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    tokens.createIndex({ tokenHash: 1 }, { unique: true }),
    tokens.createIndex({ userId: 1, purpose: 1 }),
    tokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return { users, sessions, tokens };
}
const NO_ID = { projection: { _id: 0 } } as const;

// ---------- users
export async function findUserByEmail(email: string): Promise<User | null> {
  if (usingMemory()) return [...memory().users.values()].find((u) => u.email === email) ?? null;
  return (await collections()).users.findOne({ email }, NO_ID);
}

export async function findUserById(id: string): Promise<User | null> {
  if (usingMemory()) return memory().users.get(id) ?? null;
  return (await collections()).users.findOne({ id }, NO_ID);
}

/** Returns false when the email is already taken. */
export async function insertUser(user: User): Promise<boolean> {
  if (usingMemory()) {
    if (await findUserByEmail(user.email)) return false;
    memory().users.set(user.id, structuredClone(user));
    return true;
  }
  try {
    await (await collections()).users.insertOne({ ...user });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}

/** Moves the account to a new address. Returns false when another account already uses it. */
export async function changeUserEmail(id: string, email: string): Promise<boolean> {
  if (usingMemory()) {
    const taken = await findUserByEmail(email);
    if (taken && taken.id !== id) return false;
    await updateUser(id, { email });
    return true;
  }
  try {
    await updateUser(id, { email });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}

/** Deletes the user and everything tied to their login (sessions, email tokens). */
export async function deleteUserRecords(id: string): Promise<void> {
  if (usingMemory()) {
    const m = memory();
    m.users.delete(id);
    for (const [hash, session] of m.sessions) if (session.userId === id) m.sessions.delete(hash);
    for (const [hash, token] of m.tokens) if (token.userId === id) m.tokens.delete(hash);
    return;
  }
  const { users, sessions, tokens } = await collections();
  await Promise.all([users.deleteOne({ id }), sessions.deleteMany({ userId: id }), tokens.deleteMany({ userId: id })]);
}

/** Shallow update; pass `mfa` as a whole object. */
export async function updateUser(id: string, changes: Partial<Omit<User, "id" | "createdAt">>): Promise<void> {
  const update = { ...changes, updatedAt: new Date() };
  if (usingMemory()) {
    const user = memory().users.get(id);
    if (user) memory().users.set(id, { ...user, ...structuredClone(update) });
    return;
  }
  await (await collections()).users.updateOne({ id }, { $set: update });
}

// ---------- sessions
export async function insertSession(session: Session): Promise<void> {
  if (usingMemory()) {
    memory().sessions.set(session.tokenHash, session);
    return;
  }
  await (await collections()).sessions.insertOne({ ...session });
}

export async function findSession(tokenHash: string): Promise<Session | null> {
  const session = usingMemory()
    ? memory().sessions.get(tokenHash) ?? null
    : await (await collections()).sessions.findOne({ tokenHash }, NO_ID);
  return session && session.expiresAt > new Date() ? session : null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  if (usingMemory()) {
    memory().sessions.delete(tokenHash);
    return;
  }
  await (await collections()).sessions.deleteOne({ tokenHash });
}

/** Signs the user out everywhere, optionally keeping one session (the current one). Returns how many ended. */
export async function deleteSessionsForUser(userId: string, keepTokenHash?: string): Promise<number> {
  if (usingMemory()) {
    let count = 0;
    for (const [hash, session] of memory().sessions) {
      if (session.userId === userId && hash !== keepTokenHash) {
        memory().sessions.delete(hash);
        count++;
      }
    }
    return count;
  }
  const filter = keepTokenHash ? { userId, tokenHash: { $ne: keepTokenHash } } : { userId };
  const result = await (await collections()).sessions.deleteMany(filter);
  return result.deletedCount;
}

// ---------- one-time email tokens
export async function replaceEmailToken(token: EmailToken): Promise<void> {
  if (usingMemory()) {
    for (const [hash, existing] of memory().tokens) {
      if (existing.userId === token.userId && existing.purpose === token.purpose) memory().tokens.delete(hash);
    }
    memory().tokens.set(token.tokenHash, token);
    return;
  }
  const { tokens } = await collections();
  await tokens.deleteMany({ userId: token.userId, purpose: token.purpose });
  await tokens.insertOne({ ...token });
}

/** Looks a token up without using it (to show "this link has expired" before asking for input). */
export async function peekEmailToken(tokenHash: string, purpose: EmailToken["purpose"]): Promise<EmailToken | null> {
  const token = usingMemory()
    ? memory().tokens.get(tokenHash) ?? null
    : await (await collections()).tokens.findOne({ tokenHash, purpose }, NO_ID);
  return token && token.purpose === purpose && token.expiresAt > new Date() ? token : null;
}

/** Deletes and returns the token if it exists and hasn't expired (so a link works once). */
export async function consumeEmailToken(tokenHash: string, purpose: EmailToken["purpose"]): Promise<EmailToken | null> {
  if (usingMemory()) {
    const token = memory().tokens.get(tokenHash);
    memory().tokens.delete(tokenHash);
    return token && token.purpose === purpose && token.expiresAt > new Date() ? token : null;
  }
  const token = await (await collections()).tokens.findOneAndDelete({ tokenHash, purpose }, NO_ID);
  return token && token.expiresAt > new Date() ? token : null;
}
