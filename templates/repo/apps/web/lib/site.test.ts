import { describe, expect, it } from "vitest";
import { SITE } from "./site";

// Guards the constraints directories enforce, so a copy edit that breaks them
// fails CI instead of failing at paste time.
describe("SITE (brand kit facts)", () => {
  it("short line fits the 60-character cap", () => {
    expect(SITE.short.length).toBeLessThanOrEqual(60);
  });

  it("tagline is at most 10 words", () => {
    expect(SITE.tagline.trim().split(/\s+/).length).toBeLessThanOrEqual(10);
  });

  it("url is an absolute https origin without a trailing slash", () => {
    expect(SITE.url).toMatch(/^https:\/\/[^/]+$/);
    expect(() => new URL(SITE.url)).not.toThrow();
  });

  it("brand color is a 6-digit hex", () => {
    expect(SITE.brandColor).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it("has at least one screenshot surface with unique names", () => {
    expect(SITE.surfaces.length).toBeGreaterThan(0);
    const names = SITE.surfaces.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
    for (const s of SITE.surfaces) expect(s.path.startsWith("/")).toBe(true);
  });

  it("contains no placeholder text", () => {
    const text = JSON.stringify(SITE);
    expect(text).not.toMatch(/\{Product\}|TODO|lorem ipsum|yourdomain\.com/i);
  });
});
