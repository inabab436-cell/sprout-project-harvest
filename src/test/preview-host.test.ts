import { describe, expect, it } from "vitest";
import { isPreviewHost } from "@/lib/preview-host";

describe("the trial chat shows in previews only", () => {
  it("recognises the owner's previews", () => {
    expect(isPreviewHost("id-preview--592cb007-7ad9-46f7-9b61-40916cbfbc09.lovable.app")).toBe(true);
    expect(isPreviewHost("id-preview-6--592cb007-7ad9-46f7-9b61-40916cbfbc09.lovable.app")).toBe(true);
    expect(isPreviewHost("preview--fanly.lovable.app")).toBe(true);
    expect(isPreviewHost("localhost")).toBe(true);
  });

  it("treats the published site and other addresses as public", () => {
    expect(isPreviewHost("fanly.lovable.app")).toBe(false);
    expect(isPreviewHost("project--592cb007-7ad9-46f7-9b61-40916cbfbc09.lovable.app")).toBe(false);
    expect(isPreviewHost("fanly.com")).toBe(false);
    expect(isPreviewHost("id-preview--x.example.com")).toBe(false);
  });
});
