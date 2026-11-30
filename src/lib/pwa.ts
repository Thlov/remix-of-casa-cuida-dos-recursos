/** Only this module registers the app-shell worker; preview contexts never cache. */
export async function initializeOffline() {
  if (!("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const platformDomain = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  const preview =
    platformDomain &&
    (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label));
  const internal = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (d) => host === d || host.endsWith(`.${d}`),
  );
  const refused =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    preview ||
    internal ||
    new URLSearchParams(window.location.search).get("sw") === "off";
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((r) =>
          [r.active, r.waiting, r.installing].some(
            (w) => w && new URL(w.scriptURL).pathname === "/sw.js",
          ),
        )
        .map((r) => r.unregister()),
    );
    return;
  }
  const { registerSW } = await import("virtual:pwa-register");
  registerSW({
    immediate: true,
    onRegisteredSW: async (_url, registration) => {
      if (!registration || typeof caches === "undefined") return;
      try {
        const cache = await caches.open("nexocasa-pages");
        if (!(await cache.match(location.pathname))) await cache.add(location.pathname);
      } catch {
        /* Offline on first load: leave navigation uncached. */
      }
    },
  });
}
