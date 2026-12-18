import "server-only";
import { getDb } from "@/lib/mongodb";
import { ACCESS_TTL_S, CODE_TTL_S, REFRESH_TTL_S, hashSecret, randomToken } from "./oauth";

// The OAuth side of the API (lib/api/oauth.ts): registered apps (`oauth_clients`), one-time codes (`oauth_codes`)
// and tokens (`oauth_tokens`). Codes and tokens are stored as hashes and removed by MongoDB once they expire.

export type OAuthClient = {
  id: string;
  name: string;
  redirectUris: string[];
  /** "none" for apps that can't keep a secret (most AI apps use PKCE alone). */
  authMethod: "none" | "client_secret_post" | "client_secret_basic";
  secretHash?: string;
  createdAt: Date;
};

type ClientDoc = Omit<OAuthClient, "id"> & { _id: string };
type CodeDoc = { _id: string; clientId: string; redirectUri: string; codeChallenge: string; keyId: string; userId: string; scope: string; expiresAt: Date };
type TokenDoc = { _id: string; kind: "access" | "refresh"; clientId: string; keyId: string; userId: string; scope: string; expiresAt: Date; createdAt: Date };

let ready: Promise<unknown> | null = null;

async function collections() {
  const db = await getDb();
  const clients = db.collection<ClientDoc>("oauth_clients");
  const codes = db.collection<CodeDoc>("oauth_codes");
  const tokens = db.collection<TokenDoc>("oauth_tokens");
  ready ??= Promise.all([
    codes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    tokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    tokens.createIndex({ keyId: 1 }),
    tokens.createIndex({ userId: 1, clientId: 1 }),
  ]).catch((error) => {
    ready = null;
    throw error;
  });
  await ready;
  return { clients, codes, tokens };
}

const later = (seconds: number) => new Date(Date.now() + seconds * 1000);

export async function registerClient(client: Omit<OAuthClient, "id" | "createdAt" | "secretHash">): Promise<{ id: string; secret?: string; createdAt: Date }> {
  const id = randomToken("ftc_", 24);
  const secret = client.authMethod === "none" ? undefined : randomToken("fts_", 40);
  const createdAt = new Date();
  await (await collections()).clients.insertOne({ _id: id, ...client, ...(secret ? { secretHash: hashSecret(secret) } : {}), createdAt });
  return { id, secret, createdAt };
}

export async function findClient(id: string): Promise<OAuthClient | null> {
  if (!/^ftc_[A-Za-z0-9]{24}$/.test(id)) return null;
  const doc = await (await collections()).clients.findOne({ _id: id });
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return { id: _id, ...rest };
}

export async function makeCode(data: Omit<CodeDoc, "_id" | "expiresAt">): Promise<string> {
  const code = randomToken("fto_code_", 40);
  await (await collections()).codes.insertOne({ _id: hashSecret(code), ...data, expiresAt: later(CODE_TTL_S) });
  return code;
}

/** Takes a code (once only: it is deleted as it is read). */
export async function takeCode(code: string): Promise<CodeDoc | null> {
  if (!/^fto_code_[A-Za-z0-9]{40}$/.test(code)) return null;
  const doc = await (await collections()).codes.findOneAndDelete({ _id: hashSecret(code) });
  return doc && doc.expiresAt.getTime() > Date.now() ? doc : null;
}

export type Issued = { access_token: string; refresh_token: string; expires_in: number; scope: string; token_type: "Bearer" };

export async function issueTokens(grant: { clientId: string; keyId: string; userId: string; scope: string }): Promise<Issued> {
  const access = randomToken("fto_at_", 40);
  const refresh = randomToken("fto_rt_", 48);
  const now = new Date();
  await (await collections()).tokens.insertMany([
    { _id: hashSecret(access), kind: "access", ...grant, expiresAt: later(ACCESS_TTL_S), createdAt: now },
    { _id: hashSecret(refresh), kind: "refresh", ...grant, expiresAt: later(REFRESH_TTL_S), createdAt: now },
  ]);
  return { access_token: access, refresh_token: refresh, expires_in: ACCESS_TTL_S, scope: grant.scope, token_type: "Bearer" };
}

/** Uses up a refresh token (each is good once; the app gets a new pair). */
export async function takeRefresh(token: string, clientId: string): Promise<TokenDoc | null> {
  if (!/^fto_rt_[A-Za-z0-9]{48}$/.test(token)) return null;
  const doc = await (await collections()).tokens.findOneAndDelete({ _id: hashSecret(token), kind: "refresh", clientId });
  return doc && doc.expiresAt.getTime() > Date.now() ? doc : null;
}

/** The API key an access token acts for, or null (unknown or expired). */
export async function keyIdForAccess(token: string): Promise<string | null> {
  const doc = await (await collections()).tokens.findOne({ _id: hashSecret(token), kind: "access" });
  return doc && doc.expiresAt.getTime() > Date.now() ? doc.keyId : null;
}

export async function revokeToken(token: string, clientId: string): Promise<void> {
  const { tokens } = await collections();
  const doc = await tokens.findOne({ _id: hashSecret(token), clientId });
  // Revoking either token of a sign-in ends that app's access for this person.
  if (doc) await tokens.deleteMany({ clientId, userId: doc.userId, keyId: doc.keyId });
}

/** Ends every AI-app sign-in made with a key (when the key is deleted). */
export async function revokeForKey(keyId: string): Promise<void> {
  await (await collections()).tokens.deleteMany({ keyId });
}
