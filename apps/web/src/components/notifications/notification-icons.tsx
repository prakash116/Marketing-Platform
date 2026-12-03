import { NotificationType } from "@aurevia/shared";
import {
  Banknote,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  ShieldX,
  Star,
  UserCheck,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export const notificationIcon: Record<NotificationType, LucideIcon> = {
  [NotificationType.INVITE_RECEIVED]: BriefcaseBusiness,
  [NotificationType.APPLICATION_SHORTLISTED]: Star,
  [NotificationType.APPLICATION_REJECTED]: XCircle,
  [NotificationType.HIRED]: UserCheck,
  [NotificationType.PAYMENT_CONFIRMED]: Banknote,
  [NotificationType.REVISION_REQUESTED]: Bell,
  [NotificationType.WORK_APPROVED]: CheckCircle2,
  [NotificationType.PAYOUT_SENT]: Wallet,
  [NotificationType.VERIFICATION_APPROVED]: ShieldCheck,
  [NotificationType.VERIFICATION_REJECTED]: ShieldX,
  [NotificationType.NEW_MESSAGE]: MessageCircle,
};
