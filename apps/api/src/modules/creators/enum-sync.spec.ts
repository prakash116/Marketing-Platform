import * as shared from "@aurevia/shared";
import { $Enums } from "@prisma/client";

/** The web app uses the shared enums; they must stay identical to the database enums. */
describe("shared enums match Prisma enums", () => {
  const pairs: [string, Record<string, string>, Record<string, string>][] = [
    ["UserRole", shared.UserRole, $Enums.UserRole],
    ["UserStatus", shared.UserStatus, $Enums.UserStatus],
    ["MediaStatus", shared.MediaStatus, $Enums.MediaStatus],
    ["MediaPurpose", shared.MediaPurpose, $Enums.MediaPurpose],
    ["CreatorStatus", shared.CreatorStatus, $Enums.CreatorStatus],
    ["VerificationStatus", shared.VerificationStatus, $Enums.VerificationStatus],
    [
      "VerificationRequestStatus",
      shared.VerificationRequestStatus,
      $Enums.VerificationRequestStatus,
    ],
    ["Gender", shared.Gender, $Enums.Gender],
    ["Platform", shared.Platform, $Enums.Platform],
    ["Deliverable", shared.Deliverable, $Enums.Deliverable],
    ["SampleKind", shared.SampleKind, $Enums.SampleKind],
    // creator-dashboard: jobs, chat, payments, notifications
    ["JobStatus", shared.JobStatus, $Enums.JobStatus],
    ["ApplicationStatus", shared.ApplicationStatus, $Enums.ApplicationStatus],
    ["InviteStatus", shared.InviteStatus, $Enums.InviteStatus],
    ["ContractStatus", shared.ContractStatus, $Enums.ContractStatus],
    ["DeliveryStatus", shared.DeliveryStatus, $Enums.DeliveryStatus],
    ["PaymentStatus", shared.PaymentStatus, $Enums.PaymentStatus],
    ["DisputeResolution", shared.DisputeResolution, $Enums.DisputeResolution],
    ["PayoutStatus", shared.PayoutStatus, $Enums.PayoutStatus],
    ["NotificationType", shared.NotificationType, $Enums.NotificationType],
  ];

  it.each(pairs)("%s", (_name, sharedEnum, prismaEnum) => {
    expect(Object.values(sharedEnum).sort()).toEqual(Object.values(prismaEnum).sort());
  });
});
