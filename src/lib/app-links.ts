export const PUBLISHED_APP_URL = "https://nexocasa-thlov.nexocasa-thlov.workers.dev";

export type InstallPlatform = "ios" | "android" | "desktop";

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
