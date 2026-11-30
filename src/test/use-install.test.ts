import { describe, expect, it } from "vitest";
import { isInstalledApp } from "@/hooks/use-install";

describe("isInstalledApp", () => {
  it("treats the installed PWA as an app", () => {
    expect(isInstalledApp({ standalone: true, userAgent: "Mozilla/5.0 Safari/605.1.15" })).toBe(
      true,
    );
  });

  it("treats the Electron desktop wrapper as an app", () => {
    expect(
      isInstalledApp({
        standalone: false,
        userAgent:
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36 Electron/33.0.0",
      }),
    ).toBe(true);
  });

  it("keeps the browser install option available", () => {
    expect(
      isInstalledApp({
        standalone: false,
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
      }),
    ).toBe(false);
  });
});
