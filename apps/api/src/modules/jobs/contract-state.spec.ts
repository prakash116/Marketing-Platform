import { CONTRACT_TRANSITIONS, ContractStatus } from "@aurevia/shared";
import { assertTransition } from "./contract-state";

const ALL_STATUSES = Object.values(ContractStatus);

describe("assertTransition", () => {
  it("allows every edge declared in CONTRACT_TRANSITIONS", () => {
    for (const from of ALL_STATUSES) {
      for (const to of CONTRACT_TRANSITIONS[from]) {
        expect(() => assertTransition(from, to)).not.toThrow();
      }
    }
  });

  it("rejects every pair NOT declared as an edge", () => {
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        if (CONTRACT_TRANSITIONS[from].includes(to)) continue;
        expect(() => assertTransition(from, to)).toThrow();
      }
    }
  });

  it("rejects a status moving to itself (no self-loops are declared)", () => {
    for (const status of ALL_STATUSES) {
      expect(CONTRACT_TRANSITIONS[status]).not.toContain(status);
    }
  });

  it("the main happy path (hire -> pay -> work -> approve -> payout) is reachable", () => {
    const path: ContractStatus[] = [
      ContractStatus.AWAITING_PAYMENT,
      ContractStatus.PAYMENT_SUBMITTED,
      ContractStatus.ACTIVE,
      ContractStatus.DELIVERED,
      ContractStatus.APPROVED,
      ContractStatus.PAYOUT_PENDING,
      ContractStatus.PAID_OUT,
    ];
    for (let i = 1; i < path.length; i++) {
      // Bounds are provably safe (loop starts at 1, path has a fixed length above), so the
      // non-null assertions are just working around noUncheckedIndexedAccess, not a real risk.
      expect(() => assertTransition(path[i - 1]!, path[i]!)).not.toThrow();
    }
  });

  it("a revision loops back to DELIVERED, capped by the service layer at 2 revisions", () => {
    expect(() =>
      assertTransition(ContractStatus.DELIVERED, ContractStatus.REVISION_REQUESTED),
    ).not.toThrow();
    expect(() =>
      assertTransition(ContractStatus.REVISION_REQUESTED, ContractStatus.DELIVERED),
    ).not.toThrow();
  });

  it("PAID_OUT, CANCELLED and REFUNDED are terminal: nothing can move out of them", () => {
    expect(CONTRACT_TRANSITIONS[ContractStatus.PAID_OUT]).toEqual([]);
    expect(CONTRACT_TRANSITIONS[ContractStatus.CANCELLED]).toEqual([]);
    expect(CONTRACT_TRANSITIONS[ContractStatus.REFUNDED]).toEqual([]);
  });

  it("a dispute is resolved one of three ways: resume, release for payout, or refund", () => {
    expect([...CONTRACT_TRANSITIONS[ContractStatus.DISPUTED]].sort()).toEqual(
      [ContractStatus.ACTIVE, ContractStatus.APPROVED, ContractStatus.REFUNDED].sort(),
    );
  });

  it("rejects skipping straight from AWAITING_PAYMENT to ACTIVE (payment must be submitted first)", () => {
    expect(() =>
      assertTransition(ContractStatus.AWAITING_PAYMENT, ContractStatus.ACTIVE),
    ).toThrow();
  });

  it("rejects moving a terminal PAID_OUT contract anywhere", () => {
    for (const to of ALL_STATUSES) {
      expect(() => assertTransition(ContractStatus.PAID_OUT, to)).toThrow();
    }
  });
});
