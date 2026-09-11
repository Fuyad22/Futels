import "server-only";
import type {
  ApprovalRequest,
  ApprovalStatus,
  NewApprovalRequestInput,
} from "./types";

// In-memory store for the frontend milestone. Replaced by real
// persistence (Postgres) in the backend milestone — the function
// signatures below are already async so that swap won't touch callers.

export const ACCOUNT = {
  name: "Hollis Studio",
  initial: "H",
};

const store: ApprovalRequest[] = [
  {
    id: "1",
    token: "mf-brand-round-2",
    clientName: "Marlowe & Finch",
    clientEmail: "hello@marlowefinch.co",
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
    token: "bc-homepage-redesign",
    clientName: "Bellamy & Cole",
    clientEmail: "studio@bellamycole.com",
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
    token: "pv-logo-final",
    clientName: "Petra Voss",
    clientEmail: "petra@voss-studio.com",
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
    token: "ucc-packaging-labels",
    clientName: "Union Coffee Co.",
    clientEmail: "orders@unioncoffeeco.com",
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

function generateToken(clientName: string): string {
  const slug = clientName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 20);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${slug || "request"}-${suffix}`;
}

export async function getApprovalRequests(): Promise<ApprovalRequest[]> {
  return [...store].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getApprovalRequestByToken(
  token: string
): Promise<ApprovalRequest | null> {
  return store.find((r) => r.token === token) ?? null;
}

export async function insertApprovalRequest(
  input: NewApprovalRequestInput
): Promise<ApprovalRequest> {
  const now = new Date().toISOString();
  const request: ApprovalRequest = {
    id: crypto.randomUUID(),
    token: generateToken(input.clientName),
    status: "awaiting_client",
    clientNote: null,
    createdAt: now,
    updatedAt: now,
    ...input,
  };
  store.unshift(request);
  return request;
}

export async function updateApprovalStatus(
  token: string,
  status: ApprovalStatus,
  clientNote?: string
): Promise<ApprovalRequest | null> {
  const request = store.find((r) => r.token === token);
  if (!request) return null;
  request.status = status;
  if (clientNote !== undefined) request.clientNote = clientNote;
  request.updatedAt = new Date().toISOString();
  return request;
}
