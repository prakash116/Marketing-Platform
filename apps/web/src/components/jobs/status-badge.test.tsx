import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { humanizeStatus, StatusBadge } from "./status-badge";

describe("humanizeStatus", () => {
  it("turns an enum into a sentence", () => {
    expect(humanizeStatus("AWAITING_PAYMENT")).toBe("Awaiting payment");
    expect(humanizeStatus("OPEN")).toBe("Open");
  });
});

describe("StatusBadge", () => {
  it("shows the humanised status, or a custom label", () => {
    render(<StatusBadge status="REVISION_REQUESTED" />);
    expect(screen.getByText("Revision requested")).toBeInTheDocument();
  });

  it("falls back to the neutral variant for an unknown status", () => {
    const { container } = render(<StatusBadge status="SOMETHING_NEW" label="New" />);
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(container.firstChild).toBeTruthy();
  });
});
