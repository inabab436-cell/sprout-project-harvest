import { describe, expect, it } from "vitest";
import { oauthFailure } from "@/lib/oauth-return";

describe("returning from Google", () => {
  it("reports nothing when the fan comes back signed in", () => {
    expect(oauthFailure("", "#access_token=abc&token_type=bearer")).toBeNull();
    expect(oauthFailure("", "")).toBeNull();
  });

  it("says the Google account is taken when it already belongs to another fan", () => {
    expect(oauthFailure("?error=server_error&error_code=identity_already_exists", "")).toBe("taken");
    expect(oauthFailure("", "#error=server_error&error_code=identity_already_exists")).toBe("taken");
  });

  it("reports any other refusal as a plain failure", () => {
    expect(oauthFailure("?error=access_denied", "")).toBe("failed");
    expect(oauthFailure("", "#error=server_error&error_code=unexpected_failure")).toBe("failed");
  });
});
