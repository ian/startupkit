import { expect, it } from "vitest";
import { renderSignInOtpEmail, SIGN_IN_OTP_EXPIRY_SECONDS } from "./sign-in-otp-email";

it("advertises the ten-minute sign-in code lifetime", async () => {
  const { text } = await renderSignInOtpEmail({ code: "123456" });

  expect(SIGN_IN_OTP_EXPIRY_SECONDS).toBe(600);
  expect(text).toContain("It expires in 10 minutes.");
});
