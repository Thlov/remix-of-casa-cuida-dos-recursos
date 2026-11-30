export const PUBLISHED_APP_URL = "https://nexocasa-thlov.nexocasa-thlov.workers.dev";

const RELEASE_BASE = "https://github.com/Thlov/remix-of-casa-cuida-dos-recursos/releases";
const DESKTOP_VERSION = "1.0.1";
export const RELEASE_TAG = `v${DESKTOP_VERSION}`;
export const RELEASE_URL = `${RELEASE_BASE}/tag/${RELEASE_TAG}`;

/** Direct link to a GitHub release asset, so users do not need to browse the release page. */
export function releaseAssetUrl(fileName: string) {
  return `${RELEASE_URL.replace("/tag/", "/download/")}/${fileName}`;
}

export interface DesktopDownload {
  platform: "Windows" | "macOS" | "Linux";
  label: string;
  file: string;
  extension: string;
}

export const DESKTOP_DOWNLOADS: DesktopDownload[] = [
  {
    platform: "Windows",
    label: "Windows (x64)",
    file: `NexoCasa-${DESKTOP_VERSION}-win-x64.exe`,
    extension: ".exe",
  },
  {
    platform: "macOS",
    label: "macOS (Apple Silicon)",
    file: `NexoCasa-${DESKTOP_VERSION}-mac-arm64.dmg`,
    extension: ".dmg",
  },
  {
    platform: "macOS",
    label: "macOS (Intel)",
    file: `NexoCasa-${DESKTOP_VERSION}-mac-x64.dmg`,
    extension: ".dmg",
  },
  {
    platform: "Linux",
    label: "Linux (AppImage)",
    file: `NexoCasa-${DESKTOP_VERSION}-linux-x86_64.AppImage`,
    extension: ".AppImage",
  },
  {
    platform: "Linux",
    label: "Linux (deb)",
    file: `NexoCasa-${DESKTOP_VERSION}-linux-amd64.deb`,
    extension: ".deb",
  },
];

export type InstallPlatform = "ios" | "android" | "desktop";

export type InAppBrowser = "instagram" | "facebook" | "whatsapp" | "tiktok" | "linkedin";

const IN_APP_PATTERNS: { id: InAppBrowser; pattern: RegExp }[] = [
  { id: "instagram", pattern: /instagram/i },
  { id: "facebook", pattern: /fban|fb_iab|fbav/i },
  { id: "whatsapp", pattern: /whatsapp/i },
  { id: "tiktok", pattern: /musical_ly|bytedancewebview|tiktok/i },
  { id: "linkedin", pattern: /linkedinapp/i },
];

/**
 * Embedded browsers (Instagram, WhatsApp, TikTok…) hide the "add to home
 * screen" option, so the install page has to send people to a real browser.
 */
export function detectInAppBrowser(userAgent: string): InAppBrowser | null {
  return IN_APP_PATTERNS.find(({ pattern }) => pattern.test(userAgent))?.id ?? null;
}

const IN_APP_LABELS: Record<InAppBrowser, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
};

export function inAppBrowserLabel(browser: InAppBrowser): string {
  return IN_APP_LABELS[browser];
}

/** iPadOS reports a Macintosh user agent, so touch points disambiguate it. */
export function detectPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  if (/macintosh/.test(ua) && maxTouchPoints > 1) return "ios";
  return "desktop";
}

/** Keep a URL greeting short and free of control characters before rendering. */
export function sanitizeGuestName(raw: string | null): string {
  if (!raw) return "";
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    /* Keep the raw value when the URL encoding is malformed. */
  }
  return decoded
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

export function installPageUrl(origin: string, preview: boolean, published = PUBLISHED_APP_URL) {
  return `${preview ? published : origin}/baixar`;
}

export function isInstallPreview(hostname: string, embedded: boolean, development: boolean) {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  const platform = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const preview =
    platform &&
    (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label));
  const internal = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
  return development || embedded || preview || internal;
}
