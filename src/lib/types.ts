export type ApprovalStatus =
  | "awaiting_client"
  | "changes_requested"
  | "approved"
  | "deposit_paid";

export interface ApprovalRequest {
  id: string;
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
  clientName: string;
  clientEmail: string;
  projectTitle: string;
  deliverableLabel: string;
  note: string;
  depositCents: number;
}
