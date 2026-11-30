import { ContactDetailKind, maskContactDetails } from "./chat";

describe("maskContactDetails", () => {
  it("passes ordinary text through unchanged", () => {
    const result = maskContactDetails("Can you do a 30 second reel by Friday?");
    expect(result.masked).toBe("Can you do a 30 second reel by Friday?");
    expect(result.detected).toEqual([]);
  });

  it("masks an Indian mobile number with a +91 prefix", () => {
    const result = maskContactDetails("call me on +91 98765 43210 anytime");
    expect(result.masked).not.toContain("98765");
    expect(result.detected).toContain(ContactDetailKind.PHONE);
  });

  it("masks a bare 10-digit mobile number", () => {
    const result = maskContactDetails("my number is 9876543210");
    expect(result.masked).not.toContain("9876543210");
    expect(result.detected).toContain(ContactDetailKind.PHONE);
  });

  it("masks an email address", () => {
    const result = maskContactDetails("reach me at rahul.sharma@gmail.com please");
    expect(result.masked).not.toContain("rahul.sharma@gmail.com");
    expect(result.detected).toContain(ContactDetailKind.EMAIL);
  });

  it("masks a wa.me WhatsApp link", () => {
    const result = maskContactDetails("ping me here https://wa.me/919876543210");
    expect(result.masked).not.toContain("wa.me");
    expect(result.detected).toContain(ContactDetailKind.WHATSAPP_LINK);
  });

  it("masks a UPI id without masking it as an email first", () => {
    const result = maskContactDetails("pay me at rahul@ybl instead");
    expect(result.masked).not.toContain("rahul@ybl");
    expect(result.detected).toEqual([ContactDetailKind.UPI_ID]);
  });

  it("does not mis-mask a real email as a UPI id", () => {
    const result = maskContactDetails("email is priya@paytm.com for the invoice");
    expect(result.detected).toEqual([ContactDetailKind.EMAIL]);
    expect(result.masked).not.toContain("priya@paytm.com");
  });

  it("detects more than one kind in the same message", () => {
    const result = maskContactDetails("call 9876543210 or email me at a@b.com");
    expect(result.detected.sort()).toEqual(
      [ContactDetailKind.PHONE, ContactDetailKind.EMAIL].sort(),
    );
  });

  it("is pure: calling it twice on the same input gives the same result", () => {
    const text = "call 9999999991";
    expect(maskContactDetails(text)).toEqual(maskContactDetails(text));
  });
});
