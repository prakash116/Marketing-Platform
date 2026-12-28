import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { demoCopy } from "./copy";
import { DemoForm, toWire } from "./demo-form";
import { DemoPage, demoWhatsappHref } from "./demo-page";

import type { ReactNode } from "react";

const apiMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  api: apiMock,
}));

// Braces matter: a hook that returns the mock hands vitest a "cleanup" it would call.
beforeEach(() => {
  apiMock.mockReset();
});

function withQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function fill() {
  fireEvent.change(screen.getByLabelText(demoCopy.form.name.label), { target: { value: "Asha" } });
  fireEvent.change(screen.getByLabelText(demoCopy.form.phone.label), {
    target: { value: "98765 43210" },
  });
  fireEvent.change(screen.getByLabelText(demoCopy.form.businessName.label), {
    target: { value: "Asha Salon" },
  });
  fireEvent.click(screen.getByLabelText(demoCopy.form.industries.salons));
  fireEvent.click(screen.getByLabelText(demoCopy.form.slots.evening));
}

describe("toWire", () => {
  it("sends E.164 and drops empty optionals", () => {
    const wire = toWire(
      {
        name: "A",
        phone: "98765 43210",
        businessName: "B",
        industry: "retail",
        slot: "morning",
        city: "",
        note: "",
      },
      "demo-page",
    );
    expect(wire).toEqual({
      name: "A",
      phone: "+919876543210",
      businessName: "B",
      industry: "retail",
      slot: "morning",
      city: undefined,
      note: undefined,
      source: "demo-page",
    });
  });
});

describe("DemoForm", () => {
  it("refuses to send until the required fields are right", async () => {
    withQuery(<DemoForm />);
    fireEvent.click(screen.getByRole("button", { name: demoCopy.form.submit }));
    await screen.findByText(demoCopy.form.errors.phone);
    expect(screen.getByText(demoCopy.form.errors.industry)).toBeInTheDocument();
    expect(screen.getByText(demoCopy.form.errors.slot)).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("posts to /public/demo-requests and shows the receipt", async () => {
    apiMock.mockResolvedValue({
      success: true,
      data: { id: "lead_42", createdAt: "2026-12-27T10:00:00Z" },
    });
    withQuery(<DemoForm source="header" />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: demoCopy.form.submit }));
    await screen.findByText(demoCopy.done.title);
    expect(apiMock).toHaveBeenCalledWith(
      "/public/demo-requests",
      expect.objectContaining({
        method: "POST",
        body: expect.objectContaining({
          phone: "+919876543210",
          industry: "salons",
          slot: "evening",
          source: "header",
        }),
      }),
    );
    expect(screen.getByText(/lead_42/)).toBeInTheDocument();
    expect(screen.getByText(demoCopy.done.body("evening"))).toBeInTheDocument();
  });

  it("keeps the form and explains when the request fails", async () => {
    apiMock.mockRejectedValue(new Error("boom"));
    withQuery(<DemoForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: demoCopy.form.submit }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(demoCopy.form.errors.failed),
    );
    expect(screen.getByRole("button", { name: demoCopy.form.submit })).toBeEnabled();
  });
});

describe("demoWhatsappHref", () => {
  it("is null without a number and a wa.me link with one", () => {
    expect(demoWhatsappHref(undefined)).toBeNull();
    expect(demoWhatsappHref("919999999999")).toMatch(/^https:\/\/wa\.me\/919999999999\?text=/);
  });

  it("shows the call photograph beside the form", () => {
    withQuery(<DemoPage />);
    expect(
      decodeURIComponent(
        screen.getByRole("img", { name: demoCopy.photo.alt }).getAttribute("src") ?? "",
      ),
    ).toContain("/images/demo/call.webp");
    expect(screen.getByText(demoCopy.photo.caption)).toBeInTheDocument();
  });
});
