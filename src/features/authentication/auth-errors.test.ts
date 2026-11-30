import { describe, expect, it } from "vitest";
import { signupErrorKey } from "./auth-errors";

describe("signupErrorKey", () => {
  it("explains when the verification email could not be sent", () => {
    expect(signupErrorKey({ status: 500, code: "unexpected_failure", message: "Error sending confirmation email" })).toBe("auth.errors.emailSendFailed");
  });
  it("explains rate limits", () => {
    expect(signupErrorKey({ status: 429, code: "over_email_send_rate_limit", message: "email rate limit exceeded" })).toBe("auth.errors.rateLimited");
  });
  it("falls back to a generic message", () => {
    expect(signupErrorKey({ status: 400, message: "Something else" })).toBe("auth.errors.generic");
  });
});
