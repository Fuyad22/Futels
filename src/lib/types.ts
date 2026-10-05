export type ApprovalStatus =
  | "awaiting_client"
  | "changes_requested"
  | "approved"
  | "deposit_paid";

export interface ApprovalRequest {
  id: string;
  /** The Futels user who sent it. */
  ownerId: string;
  /** Name shown to the client ("From …"). */
  senderName: string;
  token: string;
  clientName: string;
  clientEmail: string;
  projectTitle: string;
  deliverableLabel: string;
  note: string;
  depositCents: number;
  status: ApprovalStatus;
  clientNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewApprovalRequestInput {
  ownerId: string;
  senderName: string;
  clientName: string;
  clientEmail: string;
  projectTitle: string;
  deliverableLabel: string;
  note: string;
  depositCents: number;
}
