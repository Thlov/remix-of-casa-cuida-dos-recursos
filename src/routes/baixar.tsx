import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Btn, Panel } from "@/components/nexo/ui";
import { InAppBrowserNotice } from "@/components/nexo/InAppBrowserNotice";
import { useInstall } from "@/hooks/use-install";
import {
  DESKTOP_DOWNLOADS,
  PUBLISHED_APP_URL,
  RELEASE_URL,
  detectInAppBrowser,
  detectPlatform,
  installPageUrl,
  isInstallPreview,
  releaseAssetUrl,
  sanitizeGuestName,
  type InAppBrowser,
  type InstallPlatform,
} from "@/lib/app-links";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/baixar")({
  head: () =>
    pageMeta(
      "Instalar",
      "Instale o NexoCasa no Android, iPhone ou computador pelo site publicado.",
    ),
  component: Baixar,
});

const PLATFORM_LABEL: Record<InstallPlatform, string> = {
  ios: "Você está no iPhone ou iPad",
  android: "Você está no Android",
  desktop: "Você está no computador",
};

function Baixar() {
  const { prompt, installed } = useInstall();
  const [preview, setPreview] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("desktop");
  const [inApp, setInApp] = useState<InAppBrowser | null>(null);
  const [shareUrl, setShareUrl] = useState(`${PUBLISHED_APP_URL}/baixar`);
  const [guest, setGuest] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const previewNow = isInstallPreview(
      window.location.hostname,
      window.self !== window.top,
      import.meta.env.DEV,
    );
    const params = new URLSearchParams(window.location.search);
    setPreview(previewNow);
    setPlatform(detectPlatform(navigator.userAgent, navigator.maxTouchPoints));
    setInApp(detectInAppBrowser(navigator.userAgent));
    setShareUrl(installPageUrl(window.location.origin, previewNow));
    setGuest(sanitizeGuestName(params.get("nome")));
  }, []);

  async function install() {
    if (!prompt || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setMessage(
        choice.outcome === "accepted"
          ? "Instalação solicitada. Aguarde o ícone aparecer na tela inicial."
          : "Instalação cancelada. Você ainda pode instalar pelo menu do Chrome.",
      );
    } catch {
      setMessage(
        "O navegador não abriu a instalação. Use o menu do Chrome e escolha Adicionar à tela inicial.",
      );
    } finally {
      useInstall.setState({ prompt: null });
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const field = document.createElement("textarea");
        field.value = shareUrl;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(field);
        if (!ok) throw new Error("copy failed");
      }
      setCopied(true);
      setMessage("Link copiado. Cole no navegador do celular.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage("Não foi possível copiar automaticamente. Toque e segure o link para copiar.");
    }
  }

  return (
    <div className="px-5 py-6 md:mx-auto md:max-w-3xl">
      <Link
        to="/"
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar ao painel
      </Link>
      <img src="/icon-192.png" alt="" width={72} height={72} className="rounded-2xl" />
      <h1 className="mt-4 text-2xl font-semibold">Baixe o NexoCasa</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Abra direto da tela inicial, em tela cheia, como um app.
      </p>
      {guest && (
        <p className="mt-2 text-sm font-medium text-brand">Obrigado pelo interesse, {guest}!</p>
      )}

      <InAppBrowserNotice
        browser={inApp}
        platform={platform}
        onCopy={() => void copyLink()}
        copied={copied}
      />

      {installed ? (
        <Panel className="mt-6 flex items-center gap-2 text-sm">
          <CheckCircle2 className="size-5 shrink-0 text-ok" /> App instalado. O NexoCasa está aberto
          como app.
        </Panel>
      ) : preview ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-muted-foreground">
            A instalação não funciona dentro desta prévia. Abra o site publicado no navegador do seu
            celular ou computador.
          </p>
          <a
            href={`${PUBLISHED_APP_URL}/baixar`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-primary-foreground"
          >
            Abrir site para instalar <ExternalLink className="size-4" />
          </a>
        </div>
      ) : prompt ? (
        <Btn className="mt-6 w-full" disabled={busy} onClick={() => void install()}>
          <Download className="size-4" /> {busy ? "Aguardando confirmação…" : "Instalar app"}
        </Btn>
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          Sem botão de instalação? Use o menu do navegador, seguindo os passos abaixo. Se já
          instalou, abra pelo ícone NexoCasa.
        </p>
      )}
      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-muted-foreground">
        {message}
      </p>

      <Panel className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Monitor className="size-4 shrink-0 text-brand" /> {PLATFORM_LABEL[platform]}
      </Panel>

      <Panel className="mt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Abra no seu celular</p>
            <p className="mt-1 text-xs text-muted-foreground">Aponte a câmera para o QR code.</p>
            <p className="mt-2 break-all text-[10px] text-muted-foreground">{shareUrl}</p>
          </div>
          <div
            className="shrink-0 rounded-xl bg-white p-2"
            role="img"
            aria-label={`QR code para abrir ${shareUrl}`}
          >
            <QRCodeSVG value={shareUrl} size={112} level="M" bgColor="#ffffff" fgColor="#0B1218" />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn variant="outline" onClick={() => void copyLink()}>
            {copied ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />}
            {copied ? "Copiado" : "Copiar link"}
          </Btn>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold transition-colors hover:bg-surface-2"
          >
            Abrir o app agora
          </Link>
        </div>
      </Panel>

      <h2 className="mt-8 text-sm font-semibold">Passo a passo</h2>
      {platform === "ios" ? (
        <Panel className="mt-2 space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <Share className="size-4 shrink-0 text-brand" /> 1. Abra no Safari e toque em
            Compartilhar.
          </p>
          <p className="flex items-center gap-2">
            <PlusSquare className="size-4 shrink-0 text-brand" /> 2. Escolha “Adicionar à Tela de
            Início” e confirme.
          </p>
        </Panel>
      ) : platform === "android" ? (
        <Panel className="mt-2 space-y-3 text-sm">
          <p>1. Abra o site publicado no Chrome, em uma aba normal — não anônima.</p>
          <p className="flex items-center gap-2">
            <MoreVertical className="size-4 shrink-0 text-brand" /> 2. Toque no menu ⋮
          </p>
          <p className="flex items-start gap-2">
            <Download className="mt-0.5 size-4 shrink-0 text-brand" /> 3. Escolha “Instalar app” ou
            “Adicionar à tela inicial” e confirme.
          </p>
        </Panel>
      ) : (
        <Panel className="mt-2 space-y-3 text-sm">
          <p>
            1. Abra o site publicado no Chrome ou Edge. No menu ⋮, escolha “Instalar NexoCasa”; no
            Edge, procure em “Aplicativos”.
          </p>
          <p className="flex items-center gap-2">
            <Download className="size-4 shrink-0 text-brand" /> 2. Confirme a instalação e abra pelo
            ícone na área de trabalho.
          </p>
        </Panel>
      )}

      <h2 className="mt-8 text-sm font-semibold">Instaladores para computador</h2>
      <Panel className="mt-2 space-y-3">
        <p className="text-xs text-muted-foreground">
          Baixe o app nativo para o seu sistema. Por não serem assinados, Windows e macOS podem
          pedir confirmação na primeira abertura.
        </p>
        <div className="grid gap-2">
          {DESKTOP_DOWNLOADS.map((item) => (
            <a
              key={item.file}
              href={releaseAssetUrl(item.file)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm transition-colors hover:bg-surface-2"
            >
              <Download className="size-4 shrink-0 text-brand" /> {item.label}
              <span className="ml-auto text-xs text-muted-foreground">{item.extension}</span>
            </a>
          ))}
        </div>
        <a
          href={RELEASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-brand"
        >
          Ver todos os arquivos no GitHub <ExternalLink className="size-4" />
        </a>
      </Panel>

      <details className="mt-4 rounded-xl border border-border bg-surface p-4 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 font-medium">
          Instruções para as outras plataformas
        </summary>
        <div className="mt-2 space-y-4 text-xs leading-relaxed text-muted-foreground">
          <div>
            <p className="font-semibold text-foreground">Android (Chrome)</p>
            <p>
              Menu ⋮ → “Instalar app” ou “Adicionar à tela inicial”. Se abriu pelo WhatsApp ou
              Instagram, use o menu e escolha “Abrir no Chrome”.
            </p>
          </div>
          <div>
            <p className="font-semibold text-foreground">iPhone e iPad (Safari)</p>
            <p>
              Compartilhar → “Adicionar à Tela de Início”. No iPad, confirme que está usando o
              Safari.
            </p>
          </div>
          <div>
            <p className="font-semibold text-foreground">Computador (Chrome ou Edge)</p>
            <p>
              Ícone de instalação na barra de endereço ou menu ⋮ → “Instalar NexoCasa”. No Edge,
              procure em “Aplicativos”.
            </p>
          </div>
        </div>
      </details>

      <p className="mt-6 text-xs text-muted-foreground">
        O modo offline funciona no app publicado depois da primeira visita. Na prévia do editor, o
        service worker fica desligado de propósito.
      </p>
    </div>
  );
}
