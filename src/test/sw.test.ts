import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = () => readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");

describe("published service worker", () => {
  it("exists as a static asset in public/", () => {
    expect(() => source()).not.toThrow();
  });

  it("claims clients and cleans up old caches on activate", () => {
    expect(source()).toContain("clients.claim()");
    expect(source()).toMatch(/caches\.keys\(\)/);
  });

  it("serves navigations network-first without a stale HTML fallback", () => {
    const sw = source();
    expect(sw).toContain('request.mode === "navigate"');
    expect(sw).toContain("fetch(request)");
    expect(sw).not.toMatch(/precacheAndRoute/);
  });
});
