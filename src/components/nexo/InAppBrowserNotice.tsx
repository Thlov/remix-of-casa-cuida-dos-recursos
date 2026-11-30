import { Copy, TriangleAlert } from "lucide-react";
import { Btn, Panel } from "./ui";
import { inAppBrowserLabel, type InAppBrowser, type InstallPlatform } from "@/lib/app-links";

const REAL_BROWSER: Record<InstallPlatform, string> = {
  ios: "Safari",
  android: "Chrome",
  desktop: "navegador",
};

/**
 * Instagram, WhatsApp and friends open links in a stripped-down browser that
 * cannot add a site to the home screen. This notice sends people to the real
 * browser before they conclude the install is broken.
 */
export function InAppBrowserNotice({
  browser,
  platform = "ios",
  onCopy,
  copied = false,
}: {
  browser: InAppBrowser | null;
  platform?: InstallPlatform;
  onCopy: () => void;
  copied?: boolean;
}) {
  if (!browser) return null;

  const label = inAppBrowserLabel(browser);
  const target = REAL_BROWSER[platform];

  return (
    <Panel role="status" className="mt-4 border-power/40 bg-power/10 text-sm">
      <p className="flex items-center gap-2 font-semibold text-power">
        <TriangleAlert className="size-4 shrink-0" aria-hidden />
        Abrir no navegador para instalar
      </p>
      <p className="mt-2 text-muted-foreground">
        Você está no navegador interno do {label}. Ele não oferece “Adicionar à Tela de Início”.
        Toque no menu ⋯ e escolha “Abrir no {target}”, ou copie o link e cole no {target}.
      </p>
      <Btn variant="outline" className="mt-3 w-full" onClick={onCopy}>
        <Copy className="size-4" aria-hidden />
        {copied ? "Link copiado" : "Copiar link"}
      </Btn>
    </Panel>
  );
}
