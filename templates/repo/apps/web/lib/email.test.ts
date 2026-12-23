import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveEmailProvider, sendEmail } from "./email";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function stubFetch(handler: (url: string, init: RequestInit) => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init: RequestInit = {}) => handler(String(url), init)),
  );
}

const email = {
  to: "founder@example.com",
  subject: "Hi",
  text: "plain",
  html: "<b>rich</b>",
};

describe("resolveEmailProvider", () => {
  it("prefers an explicit EMAIL_PROVIDER", () => {
    expect(resolveEmailProvider({ EMAIL_PROVIDER: "postmark", RESEND_API_KEY: "r" })).toBe(
      "postmark",
    );
    expect(resolveEmailProvider({ EMAIL_PROVIDER: "Cloudflare" })).toBe("cloudflare");
  });

  it("auto-detects a configured key", () => {
    expect(resolveEmailProvider({ RESEND_API_KEY: "r" })).toBe("resend");
    expect(resolveEmailProvider({ POSTMARK_SERVER_TOKEN: "p" })).toBe("postmark");
    expect(resolveEmailProvider({ RESEND_API_KEY: "r", POSTMARK_SERVER_TOKEN: "p" })).toBe(
      "resend",
    );
  });

  it("defaults to cloudflare", () => {
    expect(resolveEmailProvider({})).toBe("cloudflare");
  });
});

describe("sendEmail provider routing", () => {
  it("sends via Resend when configured", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    stubFetch((url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 200 });
    });

    await sendEmail(email, undefined, { RESEND_API_KEY: "re_123" });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer re_123");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body).toMatchObject({ to: ["founder@example.com"], subject: "Hi" });
  });

  it("sends via Postmark when configured, with a default stream", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    stubFetch((url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 200 });
    });

    await sendEmail(email, undefined, { POSTMARK_SERVER_TOKEN: "pm_123" });

    expect(calls[0].url).toBe("https://api.postmarkapp.com/email");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers["X-Postmark-Server-Token"]).toBe("pm_123");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body).toMatchObject({
      To: "founder@example.com",
      Subject: "Hi",
      MessageStream: "outbound",
    });
  });

  it("respects an explicit stream and maps Reply-To", async () => {
    let body: Record<string, unknown> = {};
    stubFetch((_url, init) => {
      body = JSON.parse(String(init.body));
      return new Response(null, { status: 200 });
    });

    await sendEmail(
      { ...email, replyTo: "jane@example.com" },
      undefined,
      { POSTMARK_SERVER_TOKEN: "pm_123", POSTMARK_MESSAGE_STREAM: "broadcast" },
    );

    expect(body.MessageStream).toBe("broadcast");
    expect(body.ReplyTo).toBe("jane@example.com");
  });

  it.each([
    ["development", "[email] founder@example.com -> Your sign-in code: 123456"],
    ["production", "[email] Message not sent: resend is not configured"],
  ])("logs instead of sending when no provider is configured in %s", async (nodeEnv, expected) => {
    vi.stubEnv("NODE_ENV", nodeEnv);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    try {
      await sendEmail({ ...email, subject: "Your sign-in code: 123456" }, undefined, {
        EMAIL_PROVIDER: "resend",
      });

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(log.mock.calls).toEqual([[expected]]);
    } finally {
      log.mockRestore();
    }
  });
});
