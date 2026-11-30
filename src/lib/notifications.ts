export type NotificationKind = "critical" | "night" | "daily";

export type NotificationPrefs = {
  notifCritical: boolean;
  notifDaily: boolean;
  notifNight: boolean;
};

export type NotificationEnv = {
  permission: NotificationPermission | "unsupported";
  hidden: boolean;
};

export function notificationEnabled(kind: NotificationKind, prefs: NotificationPrefs): boolean {
  if (kind === "critical") return prefs.notifCritical;
  if (kind === "night") return prefs.notifNight;
  return prefs.notifDaily;
}

/**
 * Notifications only fire when the user allowed them and the app is not the
 * visible tab. Keeping this pure makes the preference rules testable.
 */
export function shouldNotify(
  kind: NotificationKind,
  prefs: NotificationPrefs,
  env: NotificationEnv,
): boolean {
  return env.permission === "granted" && env.hidden && notificationEnabled(kind, prefs);
}

export function readNotificationEnv(): NotificationEnv {
  const supported = typeof Notification !== "undefined";
  return {
    permission: supported ? Notification.permission : "unsupported",
    hidden: typeof document !== "undefined" && document.hidden,
  };
}

/** Returns true when the browser actually displayed the notification. */
export function sendNotification(
  kind: NotificationKind,
  title: string,
  body: string,
  prefs: NotificationPrefs,
  env: NotificationEnv = readNotificationEnv(),
): boolean {
  if (!shouldNotify(kind, prefs, env)) return false;
  try {
    new Notification(title, {
      body,
      tag: title,
      requireInteraction: kind === "critical",
    });
    return true;
  } catch {
    return false;
  }
}

export function permissionLabel(permission: NotificationPermission | "unsupported"): string {
  if (permission === "granted") return "Permitidas neste aparelho";
  if (permission === "denied") return "Bloqueadas pelo navegador";
  if (permission === "unsupported") return "Sem suporte neste navegador";
  return "Ainda não solicitadas";
}
