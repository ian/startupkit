import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { SITE } from "../lib/site";

// Deterministic smoke tests for the public surfaces. No agent.* steps, so no
// model provider is needed. Assertions read lib/site.ts (the single source of
// product identity) so they keep passing after a rebrand. Extend as routes are
// added; keep signed-in flows in their own file with a test.setup session.

test("home renders the hero and the primary CTA", async ({ app, screen, browser }) => {
  await app.open("/");

  await expect(browser).toHaveTitle(new RegExp(SITE.name));
  await expect(screen.getByRole("heading", { level: 1 })).toContainText(SITE.headline);
  await expect(screen.getByRole("link", { name: /start free/i }).first()).toHaveAttribute(
    "href",
    /\/signin$/,
  );
});

test("sign-in shows the email one-time-code form", async ({ app, screen }) => {
  await app.open("/signin");

  await expect(screen.getByRole("heading", { level: 1 })).toContainText("Sign in");
  await expect(screen.getByLabel("Email")).toBeVisible();
  await expect(screen.getByRole("button", { name: "Send code" })).toBeVisible();
});

test("signed-out visitors are redirected from the dashboard", async ({ app, browser }) => {
  await app.open("/dashboard");

  await expect(browser).toHaveURL(/\/signin$/);
});

test("brand kit is publicly reachable", async ({ app, screen, browser }) => {
  await app.open("/brandkit");

  await expect(browser).toHaveTitle(new RegExp(SITE.name));
  await expect(screen.getByRole("heading", { level: 1 })).toContainText(SITE.name);
});
