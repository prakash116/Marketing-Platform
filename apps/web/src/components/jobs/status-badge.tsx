import { Badge, type BadgeProps } from "@/components/ui/badge";

/** "AWAITING_PAYMENT" -> "Awaiting payment". Shared by every status badge below. */
export function humanizeStatus(status: string): string {
  const lower = status.toLowerCase().replaceAll("_", " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

type Variant = NonNullable<BadgeProps["variant"]>;

/** One variant map covering every status enum this fork touches (JobStatus,
 *  ApplicationStatus, InviteStatus, ContractStatus, PaymentStatus, PayoutStatus) —
 *  they don't collide, so one `Record<string, Variant>` is simpler than five. */
const STATUS_VARIANTS: Record<string, Variant> = {
  // JobStatus
  DRAFT: "neutral",
  OPEN: "success",
  IN_PROGRESS: "primary",
  COMPLETED: "success",
  CLOSED: "neutral",
  CANCELLED: "destructive",
  // ApplicationStatus
  APPLIED: "neutral",
  SHORTLISTED: "primary",
  HIRED: "success",
  REJECTED: "destructive",
  WITHDRAWN: "neutral",
  // InviteStatus
  PENDING: "warning",
  ACCEPTED: "success",
  DECLINED: "destructive",
  EXPIRED: "neutral",
  // ContractStatus
  AWAITING_PAYMENT: "warning",
  PAYMENT_SUBMITTED: "info",
  ACTIVE: "primary",
  DELIVERED: "info",
  REVISION_REQUESTED: "warning",
  APPROVED: "success",
  PAYOUT_PENDING: "info",
  PAID_OUT: "success",
  DISPUTED: "destructive",
  REFUNDED: "neutral",
  // PaymentStatus / PayoutStatus
  SUBMITTED: "info",
  VERIFIED: "success",
  PAID: "success",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  /** Overrides the humanized enum, e.g. APPLIED shown as "New". */
  label?: string;
  className?: string;
}) {
  return (
    <Badge variant={STATUS_VARIANTS[status] ?? "neutral"} className={className}>
      {label ?? humanizeStatus(status)}
    </Badge>
  );
}
