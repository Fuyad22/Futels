import "server-only";
import { connection } from "next/server";
import type { Collection } from "mongodb";
import { getDb, isDatabaseConfigured } from "./mongodb";
import type {
  ApprovalRequest,
  ApprovalStatus,
  NewApprovalRequestInput,
} from "./types";

// Approval requests live in MongoDB (the `approval_requests` collection)
// when MONGODB_URI is set. Without it the app runs on the in-memory demo
// data below, which resets on every restart, so local previews keep working
// with no database.

const demoStore: ApprovalRequest[] = [
  {
    id: "1",
    ownerId: "demo",
    senderName: "Nakshi Studio",
    token: "mt-brand-round-2",
    clientName: "Meghna Traders",
    clientEmail: "meghna.traders@example.com",
    projectTitle: "Brand identity, round 2",
    deliverableLabel: "brand-identity-v2.pdf",
    note: "Here's the refined logo set based on your notes last week. Let me know if anything needs another pass before we lock it in.",
    depositCents: 45000,
    status: "awaiting_client",
    clientNote: null,
    createdAt: "2026-09-09T15:00:00.000Z",
    updatedAt: "2026-09-09T15:00:00.000Z",
  },
  {
    id: "2",
    ownerId: "demo",
    senderName: "Nakshi Studio",
    token: "dt-homepage-redesign",
    clientName: "Dhaka Tea House",
    clientEmail: "dhaka.teahouse@example.com",
    projectTitle: "Homepage redesign",
    deliverableLabel: "homepage-redesign-v1.fig",
    note: "First pass on the new homepage layout, based on our kickoff call.",
    depositCents: 60000,
    status: "changes_requested",
    clientNote:
      "Loving the direction! Could the hero be a bit shorter and the pricing table move up above the fold?",
    createdAt: "2026-09-05T12:00:00.000Z",
    updatedAt: "2026-09-06T09:30:00.000Z",
  },
  {
    id: "3",
    ownerId: "demo",
    senderName: "Nakshi Studio",
    token: "nj-logo-final",
    clientName: "Nusrat Jahan",
    clientEmail: "nusrat.jahan@example.com",
    projectTitle: "Logo concepts, final round",
    deliverableLabel: "logo-concepts-v3.pdf",
    note: "Final round based on your feedback — the mark in the darker navy.",
    depositCents: 30000,
    status: "approved",
    clientNote: "This is it. Approved!",
    createdAt: "2026-09-02T08:00:00.000Z",
    updatedAt: "2026-09-03T11:00:00.000Z",
  },
  {
    id: "4",
    ownerId: "demo",
    senderName: "Nakshi Studio",
    token: "sf-packaging-labels",
    clientName: "Sonargaon Foods",
    clientEmail: "sonargaon.foods@example.com",
    projectTitle: "Packaging labels",
    deliverableLabel: "packaging-labels-final.pdf",
    note: "Final label artwork, print-ready.",
    depositCents: 25000,
    status: "deposit_paid",
    clientNote: "Perfect, thank you!",
    createdAt: "2026-08-28T14:00:00.000Z",
    updatedAt: "2026-08-29T10:00:00.000Z",
  },
];

// Stored with real Date fields so they sort and query natively; the app
// works with ISO strings.
type RequestDoc = Omit<ApprovalRequest, "createdAt" | "updatedAt"> & {
  createdAt: Date;
  updatedAt: Date;
};

const WITHOUT_ID = { projection: { _id: 0 } } as const;

let indexesReady: Promise<unknown> | null = null;

async function requestsCollection(): Promise<Collection<RequestDoc>> {
  const collection = (await getDb()).collection<RequestDoc>("approval_requests");
  indexesReady ??= Promise.all([
    collection.createIndex({ token: 1 }, { unique: true }),
    collection.createIndex({ createdAt: -1 }),
    collection.createIndex({ ownerId: 1, createdAt: -1 }),
  ]).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return collection;
}

function fromDoc(doc: RequestDoc): ApprovalRequest {
  return {
    ...doc,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

// The token is the only thing guarding a client's review link, so it gets
// 48 bits from the CSPRNG rather than Math.random.
function generateToken(clientName: string): string {
  const slug = clientName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 20);
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  return `${slug || "request"}-${suffix}`;
}

// One user's requests, newest first. Waits for a real request (connection())
// so the dashboard is never prerendered with build-time data.
export async function getApprovalRequests(ownerId: string): Promise<ApprovalRequest[]> {
  await connection();
  if (!isDatabaseConfigured()) {
    return demoStore
      .filter((r) => r.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const collection = await requestsCollection();
  const docs = await collection.find({ ownerId }, WITHOUT_ID).sort({ createdAt: -1 }).limit(500).toArray();
  return docs.map(fromDoc);
}

export async function getApprovalRequestByToken(
  token: string
): Promise<ApprovalRequest | null> {
  if (!isDatabaseConfigured()) return demoStore.find((r) => r.token === token) ?? null;
  const doc = await (await requestsCollection()).findOne({ token }, WITHOUT_ID);
  return doc ? fromDoc(doc) : null;
}

export async function insertApprovalRequest(
  input: NewApprovalRequestInput
): Promise<ApprovalRequest> {
  const now = new Date();
  const request: ApprovalRequest = {
    id: crypto.randomUUID(),
    token: generateToken(input.clientName),
    status: "awaiting_client",
    clientNote: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    ...input,
  };
  if (!isDatabaseConfigured()) {
    demoStore.unshift(request);
    return request;
  }
  await (await requestsCollection()).insertOne({ ...request, createdAt: now, updatedAt: now });
  return request;
}

/** Removes every request a user sent (account deletion). */
export async function deleteApprovalRequestsForOwner(ownerId: string): Promise<void> {
  if (!isDatabaseConfigured()) {
    for (let i = demoStore.length - 1; i >= 0; i--) if (demoStore[i].ownerId === ownerId) demoStore.splice(i, 1);
    return;
  }
  await (await requestsCollection()).deleteMany({ ownerId });
}

export async function updateApprovalStatus(
  token: string,
  status: ApprovalStatus,
  clientNote?: string
): Promise<ApprovalRequest | null> {
  if (!isDatabaseConfigured()) {
    const request = demoStore.find((r) => r.token === token);
    if (!request) return null;
    request.status = status;
    if (clientNote !== undefined) request.clientNote = clientNote;
    request.updatedAt = new Date().toISOString();
    return request;
  }
  const changes: Partial<RequestDoc> = { status, updatedAt: new Date() };
  if (clientNote !== undefined) changes.clientNote = clientNote;
  const doc = await (await requestsCollection()).findOneAndUpdate(
    { token },
    { $set: changes },
    { ...WITHOUT_ID, returnDocument: "after" }
  );
  return doc ? fromDoc(doc) : null;
}
