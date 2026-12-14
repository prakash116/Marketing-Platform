import { afterEach, describe, expect, it, vi } from "vitest";

import { localPreviewUrl } from "./local-preview";

describe("localPreviewUrl", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns the browser's blob URL for a wrapper of the same bytes and type", () => {
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:http://localhost/1234-5678");
    const file = new File(["png"], "shot.png", { type: "image/png" });
    expect(localPreviewUrl(file)).toBe("blob:http://localhost/1234-5678");
    const wrapped = create.mock.calls[0]?.[0] as Blob;
    expect(wrapped).not.toBe(file);
    expect(wrapped.type).toBe("image/png");
    expect(wrapped.size).toBe(file.size);
  });

  it("refuses anything that is not a blob: URL", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("javascript:alert(1)");
    expect(() => localPreviewUrl(new Blob())).toThrow(/blob:/);
  });
});
