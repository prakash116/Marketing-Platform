import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { paymentPageCopy as copy } from "./copy";
import { InvoiceButton, PaymentStatusBanner } from "./payment-status";

import type { PaymentPageView } from "@aurevia/shared";

const mutate = vi.fn();
vi.mock("@/lib/api/payments", () => ({
  useOpenInvoicePdf: () => ({ mutate, isPending: false }),
}));

const page: PaymentPageView = {
  contractId: "ct1",
  jobTitle: "Diwali reel",
  creatorName: "Riya",
  contractStatus: "PAYMENT_SUBMITTED",
  latestPayment: {
    id: "p1",
    utr: "123456789012",
    status: "SUBMITTED",
    rejectionReason: null,
    createdAt: "2026-12-10T06:00:00.000Z",
  },
  invoice: null,
  breakdown: { amountPaise: 1, platformFeePaise: 0, gstPaise: 0, totalPaise: 1 },
  companyUpiId: "aurevia@upi",
  companyUpiName: "Aurevia",
  upiLink: "upi://pay",
  qrData: "upi://pay",
  gstSplit: { mode: "INTER", cgstPaise: 0, sgstPaise: 0, igstPaise: 0 },
};

beforeEach(() => mutate.mockClear());

describe("PaymentStatusBanner", () => {
  it("renders nothing without a payment", () => {
    const { container } = render(<PaymentStatusBanner page={{ ...page, latestPayment: null }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("under review", () => {
    render(<PaymentStatusBanner page={page} />);
    expect(screen.getByRole("status")).toHaveTextContent(copy.underReview);
    expect(screen.getByRole("status")).toHaveTextContent("123456789012");
  });

  it("rejected with a reason and a next step while payment is still awaited", () => {
    const latest = { ...page.latestPayment!, status: "REJECTED" as const, rejectionReason: "Typo" };
    const { unmount } = render(
      <PaymentStatusBanner
        page={{ ...page, latestPayment: latest, contractStatus: "AWAITING_PAYMENT" }}
      />,
    );
    expect(screen.getByText(copy.rejected)).toBeInTheDocument();
    expect(screen.getByText("Typo")).toBeInTheDocument();
    expect(screen.getByText(copy.rejectedNext)).toBeInTheDocument();
    unmount();

    render(
      <PaymentStatusBanner
        page={{
          ...page,
          latestPayment: { ...latest, rejectionReason: null },
          contractStatus: "CANCELLED",
        }}
      />,
    );
    expect(screen.queryByText(copy.rejectedNext)).toBeNull();
    expect(screen.queryByText(copy.rejectedReason + ":")).toBeNull();
  });

  it("verified with an invoice button that opens the PDF", () => {
    render(
      <PaymentStatusBanner
        page={{
          ...page,
          latestPayment: { ...page.latestPayment!, status: "VERIFIED" },
          invoice: { id: "inv1", number: "AUR-0001" },
        }}
      />,
    );
    expect(screen.getByText(copy.verified)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.invoice("AUR-0001") }));
    expect(mutate).toHaveBeenCalledWith("inv1", expect.anything());
  });
});

describe("InvoiceButton", () => {
  it("uses the aria label when given", () => {
    render(
      <InvoiceButton invoiceId="inv2" label="PDF" ariaLabel="Download AUR-0002" variant="ghost" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Download AUR-0002" }));
    expect(mutate).toHaveBeenCalledWith("inv2", expect.anything());
  });
});
