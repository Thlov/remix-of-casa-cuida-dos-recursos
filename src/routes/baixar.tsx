import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Share, PlusSquare, MoreVertical, Download, ArrowLeft, ExternalLink, Monitor, CheckCircle2 } from "lucide-react";
import { Panel, Btn } from "@/components/nexo/ui";
import { useInstall } from "@/hooks/use-install";
import { isInstallPreview, PUBLISHED_APP_URL } from "@/lib/app-links";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/baixar")({
  head: () => pageMeta("Instalar", "Instale o NexoCasa no Android, iPhone ou computador pelo site publicado."),
  component: Baixar,
});

function Baixar() {
  const { prompt, installed } = useInstall();
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setPreview(isInstallPreview(window.location.hostname, window.self !== window.top, import.meta.env.DEV));
  }, []);
  async function install() {
    if (!prompt || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setMessage(choice.outcome === "accepted" ? "Instalação solicitada. Aguarde o ícone aparecer na tela inicial." : "Instalação cancelada. Você ainda pode instalar pelo menu do Chrome.");
    } catch {
      setMessage("O navegador não abriu a instalação. Use o menu do Chrome e escolha Adicionar à tela inicial.");
    } finally {
      useInstall.setState({ prompt: null });
      setBusy(false);
    }
  }
  return <div className="px-5 py-6">
    <Link to="/" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4"/> Voltar ao painel</Link>
    <img src="/icon-192.png" alt="" width={72} height={72} className="rounded-2xl"/>
    <h1 className="mt-4 text-2xl font-semibold">Instale o NexoCasa</h1>
    <p className="mt-1 text-sm text-muted-foreground">Abra direto da tela inicial, em tela cheia, como um app.</p>
    {installed ? <Panel className="mt-6 flex items-center gap-2 text-sm"><CheckCircle2 className="size-5 shrink-0 text-ok"/> O NexoCasa está aberto como app.</Panel>
      : preview ? <div className="mt-6 space-y-3"><p className="text-sm text-muted-foreground">A instalação não funciona dentro desta prévia. Abra o site publicado no Chrome do seu celular.</p><a href={`${PUBLISHED_APP_URL}/baixar`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-primary-foreground">Abrir site para instalar <ExternalLink className="size-4"/></a></div>
      : prompt ? <Btn className="mt-6 w-full" disabled={busy} onClick={() => void install()}><Download className="size-4"/> {busy ? "Aguardando confirmação…" : "Instalar agora"}</Btn>
      : <p className="mt-6 text-sm text-muted-foreground">Sem botão de instalação? Use o menu do navegador, seguindo os passos abaixo. Se já instalou, abra pelo ícone NexoCasa.</p>}
    {message && <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p>}
    <h2 className="mt-8 text-sm font-semibold">Android (Chrome)</h2>
    <Panel className="mt-2 space-y-3 text-sm"><p>1. Abra o site publicado no Chrome, em uma aba normal — não anônima.</p><p className="flex items-center gap-2"><MoreVertical className="size-4 shrink-0 text-brand"/> 2. Toque no menu ⋮</p><p className="flex items-start gap-2"><Download className="mt-0.5 size-4 shrink-0 text-brand"/> 3. Escolha “Adicionar à tela inicial” ou “Instalar app” e confirme.</p></Panel>
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Abriu pelo WhatsApp, Instagram ou outro app? Use o menu e escolha “Abrir no Chrome”. Se a opção não aparecer, atualize o Chrome e tente fora da aba anônima.</p>
    <h2 className="mt-8 text-sm font-semibold">iPhone (Safari)</h2>
    <Panel className="mt-2 space-y-2 text-sm"><p className="flex items-center gap-2"><Share className="size-4 shrink-0 text-brand"/> Toque em Compartilhar</p><p className="flex items-center gap-2"><PlusSquare className="size-4 shrink-0 text-brand"/> Escolha "Adicionar à Tela de Início"</p></Panel>
    <h2 className="mt-6 flex items-center gap-2 text-sm font-semibold"><Monitor className="size-4 text-brand"/> Computador (Chrome ou Edge)</h2>
    <Panel className="mt-2 space-y-2 text-sm"><p>Abra o site publicado no Chrome ou Edge. No menu ⋮, escolha “Instalar NexoCasa”; no Edge, procure em “Aplicativos”.</p><a href={PUBLISHED_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-medium text-brand">Abrir no computador <ExternalLink className="size-4"/></a></Panel>
    <p className="mt-6 text-xs text-muted-foreground">O modo offline funciona só no app publicado, não na prévia.</p>
  </div>;
}
