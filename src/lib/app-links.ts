export const PUBLISHED_APP_URL = "https://casa-cuida-dos-recursos.lovable.app";

export function isInstallPreview(hostname: string, embedded: boolean, development: boolean) {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  const platform = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const preview = platform && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label));
  const internal = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(domain => host === domain || host.endsWith(`.${domain}`));
  return development || embedded || preview || internal;
}