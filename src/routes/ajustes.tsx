import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { useNexo, type Settings } from "@/store/nexo";
import { PageHeader, DataMode } from "@/components/nexo/shared";
import { Panel, SectionTitle, Btn, Segmented } from "@/components/nexo/ui";
import { EXAMPLE_PAYLOAD, testConnection, topicFor, type RealConfig } from "@/lib/telemetry";

export const Route = createFileRoute("/ajustes")({
  head: () => ({ meta: [{ title: "Ajustes — NexoCasa" }, { name: "description", content: "Limites, notificações e conexão do NexoCasa" }, { property: "og:title", content: "Ajustes — NexoCasa" }, { property: "og:description", content: "Limites, notificações e conexão do NexoCasa" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Ajustes,
});

function Num({ label, value, onChange, min, max, suffix }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; suffix: string }) {
  return <label className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0">{label}</span><span className="flex shrink-0 items-center gap-2"><input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n))); }} className="h-11 w-20 rounded-lg border border-border bg-background px-2 text-right"/><span className="w-10 text-xs text-muted-foreground">{suffix}</span></span></label>;
}
function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return <div className="flex min-h-11 items-center justify-between gap-3 py-2"><div className="min-w-0"><p className="text-sm">{label}</p>{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div><button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-surface-2"}`}><span className={`absolute top-1 size-5 rounded-full bg-foreground transition-all ${checked ? "left-6" : "left-1"}`}/></button></div>;
}

function Ajustes() {
  const s = useNexo((x) => x.settings);
  const mode = useNexo((x) => x.mode);
  const lastMsg = useNexo((x) => x.realLastMsgMs);
  const set = useNexo((x) => x.setSettings);
  const up = (p: Partial<Settings>) => set(p);
  const upReal = (p: Partial<RealConfig>) => set({ real: { ...s.real, ...p } });
  const [testing, setTesting] = useState(false);
  const test = async () => {
    setTesting(true);
    try { const ms = await testConnection(s.real); toast.success("Conexão OK", { description: `Resposta em ${ms} ms` }); }
    catch { toast.error("Não foi possível conectar", { description: "Confira o endereço e se o broker aceita conexões pelo navegador." }); }
    finally { setTesting(false); }
  };
  const askNotif = async () => {
    if (typeof Notification === "undefined") { toast.error("Este navegador não suporta notificações"); return; }
    const p = await Notification.requestPermission();
    p === "granted" ? toast.success("Notificações ativadas") : toast.info("Permissão não concedida");
  };
  return <div className="px-4 py-6 pb-28">
    <PageHeader title="Ajustes" subtitle="Limites de detecção, avisos e conexão" />
    <SectionTitle>Fonte de dados</SectionTitle>
    <DataMode />
    {mode === "real" && <Panel className="mt-3 space-y-3">
      <Segmented label="Protocolo" value={s.real.protocol} onChange={(v) => upReal({ protocol: v })} options={[{ value: "mqtt", label: "MQTT" }, { value: "ws", label: "WebSocket" }, { value: "rest", label: "REST" }]} />
      <label className="block text-sm">Endereço<input value={s.real.url} onChange={(e) => upReal({ url: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"/></label>
      <label className="block text-sm">ID da casa<input value={s.real.casaId} onChange={(e) => upReal({ casaId: e.target.value.trim() })} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"/></label>
      <Num label="Intervalo de envio" value={s.real.intervalSec} min={1} max={300} suffix="s" onChange={(v) => upReal({ intervalSec: v })} />
      <p className="text-xs text-muted-foreground">Tópico: <code>{topicFor(s.real.casaId, "aqua")}</code> · Última mensagem: {lastMsg ? new Date(lastMsg).toLocaleTimeString("pt-BR") : "nenhuma ainda"}</p>
      <Btn variant="outline" className="w-full" onClick={test} disabled={testing}>{testing ? "Testando…" : "Testar conexão"}</Btn>
      <details className="text-xs"><summary className="min-h-11 cursor-pointer py-3 font-medium">Formato da mensagem do ESP32</summary><pre className="overflow-x-auto rounded-lg bg-background p-3">{EXAMPLE_PAYLOAD}</pre></details>
    </Panel>}

    <SectionTitle>Água — NexoAqua</SectionTitle>
    <Panel>
      <Num label="Fluxo contínuo de dia" value={s.aquaDayMin} min={1} max={120} suffix="min" onChange={(v) => up({ aquaDayMin: v })} />
      <Num label="Fluxo contínuo à noite" value={s.aquaNightMin} min={1} max={60} suffix="min" onChange={(v) => up({ aquaNightMin: v })} />
      <label className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm">Noite começa<input type="time" value={s.nightStart} onChange={(e) => e.target.value && up({ nightStart: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2"/></label>
      <label className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm">Noite termina<input type="time" value={s.nightEnd} onChange={(e) => e.target.value && up({ nightEnd: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2"/></label>
    </Panel>
    <SectionTitle>Energia — NexoPower</SectionTitle>
    <Panel>
      <Num label="Avisar acima do padrão" value={s.powerThreshold} min={1} max={50} suffix="%" onChange={(v) => up({ powerThreshold: v })} />
      <Num label="Meta mensal" value={s.powerGoalKwh} min={10} max={2000} suffix="kWh" onChange={(v) => up({ powerGoalKwh: v })} />
    </Panel>
    <SectionTitle>Notificações</SectionTitle>
    <Panel>
      <Toggle label="Alertas críticos (gás)" checked={s.notifCritical} onChange={(v) => up({ notifCritical: v })} />
      <Toggle label="Resumo diário" checked={s.notifDaily} onChange={(v) => up({ notifDaily: v })} />
      <Toggle label="Avisos noturnos de água" checked={s.notifNight} onChange={(v) => up({ notifNight: v })} />
      <Btn variant="ghost" className="mt-2 w-full" onClick={askNotif}>Permitir notificações no aparelho</Btn>
    </Panel>
    <SectionTitle>Demonstração</SectionTitle>
    <Panel>
      <Toggle label="NexoCasa+" hint="Mostra recursos do plano pago" checked={s.plusDemo} onChange={(v) => up({ plusDemo: v })} />
      <Toggle label="Piloto só com Água" hint="Desativa Energia e Gás" checked={s.pilotAquaOnly} onChange={(v) => up({ pilotAquaOnly: v })} />
    </Panel>
    <Link to="/baixar" className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold"><Download className="size-4"/> Instalar no celular</Link>
  </div>;
}
