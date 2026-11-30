import { afterEach, describe, expect, it, vi } from "vitest";
import { observeInstallation, useInstall, type InstallPrompt } from "@/hooks/use-install";
import { isInstallPreview } from "@/lib/app-links";

afterEach(() => useInstall.setState({ prompt: null, installed: false }));

describe("Installation", () => {
  it("keeps an install prompt received before opening the installation page", async () => {
    const cleanup = observeInstallation();
    const event = new Event("beforeinstallprompt", { cancelable: true }) as InstallPrompt;
    event.prompt = vi.fn(async () => {});
    event.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(useInstall.getState().prompt).toBe(event);
    await useInstall.getState().prompt?.prompt();
    expect(event.prompt).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event("appinstalled"));
    expect(useInstall.getState().installed).toBe(true);
    expect(useInstall.getState().prompt).toBeNull();
    cleanup();
  });

  it("does not retain event listeners after the shell unmounts", () => {
    observeInstallation()();
    window.dispatchEvent(new Event("beforeinstallprompt"));
    expect(useInstall.getState().prompt).toBeNull();
  });

  it("directs preview users to the published app instead of installing a preview", () => {
    expect(
      isInstallPreview(
        "id-preview--0d8ac0b5-26cc-4d28-bda8-23158e9dda3f.lovable.app",
        false,
        false,
      ),
    ).toBe(true);
    expect(isInstallPreview("casa-cuida-dos-recursos.lovable.app", true, false)).toBe(true);
    expect(isInstallPreview("localhost", false, true)).toBe(true);
    expect(isInstallPreview("casa-cuida-dos-recursos.lovable.app", false, false)).toBe(false);
  });
});
