import { describe, expect, it } from "vitest";
import {
  notificationEnabled,
  permissionLabel,
  shouldNotify,
  type NotificationPrefs,
} from "@/lib/notifications";

const prefs: NotificationPrefs = {
  notifCritical: true,
  notifDaily: false,
  notifNight: true,
};

describe("notification preferences", () => {
  it("maps each alert kind to its own preference", () => {
    expect(notificationEnabled("critical", prefs)).toBe(true);
    expect(notificationEnabled("night", prefs)).toBe(true);
    expect(notificationEnabled("daily", prefs)).toBe(false);
  });

  it("requires permission and a backgrounded app", () => {
    expect(shouldNotify("critical", prefs, { permission: "granted", hidden: true })).toBe(true);
    expect(shouldNotify("critical", prefs, { permission: "default", hidden: true })).toBe(false);
    expect(shouldNotify("critical", prefs, { permission: "denied", hidden: true })).toBe(false);
    expect(shouldNotify("critical", prefs, { permission: "granted", hidden: false })).toBe(false);
  });

  it("keeps daily alerts quiet when the user disabled them", () => {
    expect(shouldNotify("daily", prefs, { permission: "granted", hidden: true })).toBe(false);
  });

  it("describes every permission state", () => {
    expect(permissionLabel("granted")).toContain("Permitidas");
    expect(permissionLabel("denied")).toContain("Bloqueadas");
    expect(permissionLabel("unsupported")).toContain("Sem suporte");
    expect(permissionLabel("default")).toContain("não solicitadas");
  });
});
