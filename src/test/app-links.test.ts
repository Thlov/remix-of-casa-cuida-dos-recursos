import { describe, expect, it } from "vitest";
import {
  DESKTOP_DOWNLOADS,
  PUBLISHED_APP_URL,
  RELEASE_URL,
  detectInAppBrowser,
  detectPlatform,
  inAppBrowserLabel,
  installPageUrl,
  releaseAssetUrl,
  sanitizeGuestName,
} from "@/lib/app-links";

describe("detectPlatform", () => {
  it("recognizes iPhone and iPad user agents", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)")).toBe("ios");
  });

  it("recognizes iPadOS when it reports a Macintosh user agent", () => {
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe("ios");
  });

  it("recognizes Android and desktop", () => {
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8)")).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe("desktop");
    expect(detectPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("desktop");
  });
});

describe("sanitizeGuestName", () => {
  it("decodes, collapses whitespace and trims the greeting", () => {
    expect(sanitizeGuestName("%20Ana%20%20Maria%20")).toBe("Ana Maria");
  });

  it("drops control characters and caps the length", () => {
    expect(sanitizeGuestName("Ana\u0000Maria")).toBe("AnaMaria");
    expect(sanitizeGuestName("a".repeat(80))).toHaveLength(40);
  });

  it("survives malformed encoding and empty values", () => {
    expect(sanitizeGuestName("%E0%A4%A")).toBe("%E0%A4%A");
    expect(sanitizeGuestName(null)).toBe("");
  });
});

describe("detectInAppBrowser", () => {
  it("recognizes the embedded browsers that hide the install menu", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 320.0.0.39.101",
      ),
    ).toBe("instagram");
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 [FB_IAB/FB4A;FBAV/450.0.0.0]",
      ),
    ).toBe("facebook");
    expect(detectInAppBrowser("Mozilla/5.0 (iPhone) WhatsApp/2.24.1.76 A")).toBe("whatsapp");
    expect(
      detectInAppBrowser("Mozilla/5.0 (Linux; Android 14) musical_ly_2024 BytedanceWebview"),
    ).toBe("tiktok");
    expect(detectInAppBrowser("Mozilla/5.0 (iPhone) LinkedInApp/9.30")).toBe("linkedin");
  });

  it("returns null for regular browsers", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBeNull();
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
      ),
    ).toBeNull();
  });

  it("labels each in-app browser for the warning copy", () => {
    expect(inAppBrowserLabel("instagram")).toBe("Instagram");
    expect(inAppBrowserLabel("whatsapp")).toBe("WhatsApp");
  });
});

describe("installPageUrl", () => {
  it("uses the current origin outside the preview", () => {
    expect(installPageUrl("https://casa.test", false)).toBe("https://casa.test/baixar");
  });

  it("falls back to the published app inside the preview", () => {
    expect(installPageUrl("https://preview.test", true)).toBe(`${PUBLISHED_APP_URL}/baixar`);
  });
});

describe("desktop downloads", () => {
  it("builds asset URLs from the published release", () => {
    expect(releaseAssetUrl("NexoCasa-1.0.1-win-x64.exe")).toBe(
      `${RELEASE_URL.replace("/tag/", "/download/")}/NexoCasa-1.0.1-win-x64.exe`,
    );
  });

  it("offers an installer for Windows, macOS and Linux", () => {
    const platforms = new Set(DESKTOP_DOWNLOADS.map((item) => item.platform));
    expect(platforms).toEqual(new Set(["Windows", "macOS", "Linux"]));
    expect(DESKTOP_DOWNLOADS.every((item) => item.file.endsWith(item.extension))).toBe(true);
  });
});
