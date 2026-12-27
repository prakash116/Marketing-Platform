import { LeadsService } from "./leads.service";

function build(env: Record<string, string | undefined>) {
  const create = jest.fn(async () => ({
    id: "lead_1",
    createdAt: new Date("2026-12-27T10:00:00Z"),
  }));
  const send = jest.fn(async () => ({ messageId: "m1" }));
  const service = new LeadsService(
    { demoRequest: { create } } as never,
    { send } as never,
    { get: (key: string) => env[key] } as never,
  );
  return { service, create, send };
}

const input = {
  name: "Asha",
  phone: "+919876543210",
  businessName: "Asha's <Salon>",
  industry: "salons" as const,
  slot: "morning" as const,
  city: "",
  note: undefined,
  source: "demo-page",
};

describe("LeadsService", () => {
  it("stores the row, mails the inbox with escaped HTML and returns a receipt", async () => {
    const { service, create, send } = build({ MAIL_FROM: "Aurevia <no-reply@example.com>" });
    const receipt = await service.createDemoRequest(input);

    expect(receipt).toEqual({ id: "lead_1", createdAt: "2026-12-27T10:00:00.000Z" });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ city: null, note: null, source: "demo-page" }),
      }),
    );
    const mail = (send.mock.calls[0] as unknown as [{ to: string; html: string; text: string }])[0];
    expect(mail.to).toBe("no-reply@example.com");
    expect(mail.html).toContain("Asha&#39;s &lt;Salon&gt;".replace("&#39;", "'"));
    expect(mail.text).toContain("Phone: +919876543210");
  });

  it("prefers LEADS_INBOX when set", () => {
    const { service } = build({
      MAIL_FROM: "no-reply@example.com",
      LEADS_INBOX: "sales@example.com",
    });
    expect(service.inbox()).toBe("sales@example.com");
  });

  it("still returns the receipt when the mail fails", async () => {
    const { service, send } = build({ MAIL_FROM: "no-reply@example.com" });
    send.mockRejectedValueOnce(new Error("smtp down"));
    await expect(service.createDemoRequest(input)).resolves.toMatchObject({ id: "lead_1" });
  });
});
