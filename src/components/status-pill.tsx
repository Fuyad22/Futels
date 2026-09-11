import type { ApprovalStatus } from "@/lib/types";
import { CheckIcon } from "@/components/icons";

const STATUS_CONFIG: Record<
  ApprovalStatus,
  { label: string; className: string; showCheck: boolean }
> = {
  awaiting_client: {
    label: "Awaiting client",
    className: "bg-black/[0.06] text-[#55545A]",
    showCheck: false,
  },
  changes_requested: {
    label: "Changes requested",
    className: "bg-gold-bg text-gold-text",
    showCheck: false,
  },
  approved: {
    label: "Approved",
    className: "bg-sage-bg text-sage-text",
    showCheck: true,
  },
  deposit_paid: {
    label: "Deposit paid",
    className: "bg-sage-bg text-sage-text",
    showCheck: true,
  },
};

export function StatusPill({ status }: { status: ApprovalStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-semibold ${config.className}`}
    >
      {config.showCheck && <CheckIcon className="h-[11px] w-[11px]" />}
      {config.label}
    </span>
  );
}
