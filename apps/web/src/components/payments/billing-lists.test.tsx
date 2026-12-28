import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InvoicesList, PaymentsList } from "./billing-lists";
import { billingCopy as copy } from "./copy";

import type { BusinessInvoiceView, BusinessPaymentView } from "@aurevia/shared";

type QueryState = {
  data?: { pages: { data: unknown[] }[] };
  isLoading: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => void;
  fetchNextPage: () => void;
};

const payments = { current: {} as QueryState };
const invoices = { current: {} as QueryState };
const openInvoice = vi.fn();
vi.mock("@/lib/api/payments", () => ({
  useBusinessPayments: () => payments.current,
  useBusinessInvoices: () => invoices.current,
  useOpenInvoicePdf: () => ({ mutate: openInvoice, isPending: false }),
}));

const idle = (data: unknown[]): QueryState => ({
  data: { pages: [{ data }] },
  isLoading: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  refetch: vi.fn(),
  fetchNextPage: vi.fn(),
});

const payment: BusinessPaymentView = {
  id: "p1",
  contractId: "ct1",
  title: "Diwali reel",
  creatorName: "Riya",
  totalPaise: 590_000,
  utr: "123456789012",
  status: "VERIFIED",
  invoiceId: "inv1",
  rejectionReason: null,
  refund: null,
  canResubmit: false,
  createdAt: "2026-12-10T06:00:00.000Z",
};

const invoice: BusinessInvoiceView = {
  id: "inv1",
  number: "AUR-0001",
  contractId: "ct1",
  title: "Diwali reel",
  creatorName: "Riya",
  totalPaise: 590_000,
  createdAt: "2026-12-11T06:00:00.000Z",
};

beforeEach(() => {
  openInvoice.mockClear();
  payments.current = idle([]);
  invoices.current = idle([]);
});

describe("PaymentsList", () => {
  it("shows skeletons, then an error with retry", () => {
    payments.current = { ...idle([]), isLoading: true };
    const { unmount } = render(<PaymentsList filter="all" onFilter={vi.fn()} />);
    expect(screen.queryByText(copy.emptyPayments)).toBeNull();
    unmount();

    payments.current = { ...idle([]), isError: true };
    render(<PaymentsList filter="all" onFilter={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: copy.retry }));
    expect(payments.current.refetch).toHaveBeenCalled();
  });

  it("empty copy depends on the filter, and filter chips call back", () => {
    const onFilter = vi.fn();
    const { unmount } = render(<PaymentsList filter="all" onFilter={onFilter} />);
    expect(screen.getByText(copy.emptyPayments)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.statusAll })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Rejected" }));
    expect(onFilter).toHaveBeenCalledWith("REJECTED");
    unmount();

    render(<PaymentsList filter="REJECTED" onFilter={onFilter} />);
    expect(screen.getByText(copy.emptyPaymentsFiltered)).toBeInTheDocument();
  });

  it("renders rows: invoice button, pay-again link, rejection reason and load more", () => {
    payments.current = {
      ...idle([
        payment,
        {
          ...payment,
          id: "p2",
          status: "REJECTED",
          invoiceId: null,
          canResubmit: true,
          rejectionReason: "Wrong UTR",
        },
        { ...payment, id: "p3", status: "SUBMITTED", invoiceId: null },
      ]),
      hasNextPage: true,
    };
    render(<PaymentsList filter="all" onFilter={vi.fn()} />);
    expect(screen.getAllByRole("link", { name: copy.openContract("Diwali reel") })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: copy.invoiceFor("Diwali reel") }));
    expect(openInvoice).toHaveBeenCalledWith("inv1", expect.anything());
    expect(screen.getByRole("link", { name: /Pay again/ })).toHaveAttribute(
      "href",
      "/business/contracts/ct1/payment",
    );
    expect(screen.getByText("Wrong UTR")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.loadMore }));
    expect(payments.current.fetchNextPage).toHaveBeenCalled();
  });
});

describe("InvoicesList", () => {
  it("renders the empty state and then invoice rows", () => {
    const { unmount } = render(<InvoicesList />);
    expect(screen.getByText(copy.emptyInvoices)).toBeInTheDocument();
    unmount();

    invoices.current = idle([invoice]);
    render(<InvoicesList />);
    expect(screen.getByText("AUR-0001")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Diwali reel" })).toHaveAttribute(
      "href",
      "/business/contracts/ct1",
    );
    fireEvent.click(screen.getByRole("button", { name: copy.downloadLabel("AUR-0001") }));
    expect(openInvoice).toHaveBeenCalledWith("inv1", expect.anything());
  });
});
