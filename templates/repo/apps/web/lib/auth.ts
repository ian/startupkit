import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sendEmail } from "./email";
import { BETTER_AUTH_URL } from "./urls";
import { renderSignInOtpEmail, SIGN_IN_OTP_EXPIRY_SECONDS } from "@/emails/sign-in-otp-email";

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

// Cloudflare bindings (D1) are only available per-request, so the auth instance
// is built on demand rather than at module scope.
export async function getAuth() {
  const { env } = await getCloudflareContext({ async: true });

  // process.env is unset inside ctx.waitUntil responders in `next dev`, so fall
  // back to the Cloudflare env binding. Without this, tokens minted in those
  // responders get signed with the wrong secret and fail verification (401).
  const secret = process.env.BETTER_AUTH_SECRET ?? env.BETTER_AUTH_SECRET;
  if (!secret) {
    console.error(
      "[auth] BETTER_AUTH_SECRET is unset (checked process.env and the Cloudflare " +
        "env binding) — sessions will intermittently fail verification and users " +
        "will be randomly signed out.",
    );
  }

  return betterAuth({
    database: env.DB,
    secret,
    baseURL: BETTER_AUTH_URL,
    // Behind Cloudflare the real client IP is in cf-connecting-ip; tell
    // better-auth to trust it so login rate limiting works.
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"],
      },
    },
    socialProviders: isGoogleConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        }
      : {},
    plugins: [
      emailOTP({
        expiresIn: SIGN_IN_OTP_EXPIRY_SECONDS,
        sendVerificationOTP: async ({ email, otp, type }) => {
          const { html, text } = await renderSignInOtpEmail({ code: otp });
          await sendEmail(
            {
              to: email,
              subject:
                type === "sign-in"
                  ? `Your sign-in code: ${otp}`
                  : `Your verification code: ${otp}`,
              text,
              html,
            },
            env.EMAIL,
          );
        },
      }),
      nextCookies(),
    ],
  });
}
