import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Clock3, ShieldAlert } from "lucide-react";
import { useNexo, alertImpact } from "@/store/nexo";
import { Btn, Panel, SectionTitle } from "@/components/nexo/ui";
import { PageHeader, ModuleIcon } from "@/components/nexo/shared";
import { ConsumptionChart } from "@/components/nexo/Chart";
import { fmtClock, MODULE_META } from "@/lib/format";
import { pageMeta } from "@/lib/meta";
export const Route = createFileRoute("/evento/$id")({
  head: () =>
    pageMeta(
      "Detalhe do alerta",
      "Entenda o sinal, acompanhe o incidente e veja as ações para cuidar da sua casa.",
    ),
  component: Event,
});
function Event() {
  const { id } = Route.useParams();
  const s = useNexo();
  const navigate = useNavigate();
  const a = s.alerts.find((x) => x.id === id);
  if (!a)
    return (
      <div className="px-5 pb-6">
        <PageHeader title="Alerta indisponível" back />
        <Panel>
          <p className="text-sm text-muted-foreground">
            Este evento não está mais ativo neste aparelho.
          </p>
          <Link to="/" className="mt-4 inline-flex min-h-11 items-center text-brand">
            Voltar ao painel
          </Link>
        </Panel>
      </div>
    );
  const impact = alertImpact(a, s);
  const finish = (how: "resolved" | "normal-use") => {
    s.resolveAlert(id, how);
    void navigate({ to: "/" });
  };
  const data = Array.from({ length: 12 }, (_, i) => ({
    label: fmtClock(a.startMin + i),
    baseline: a.module === "aqua" ? 0 : a.module === "power" ? 389 : 3,
    real:
      a.module === "aqua"
        ? 1.8 + i * 0.05
        : a.module === "power"
          ? 390 + Math.min(i * 5, 30)
          : Math.min(420, 3 + i * 38),
    ...(a.startMin + i === a.alertMin ? { alert: id } : {}),
  }));
  return (
    <div className="animate-nx-fade px-5 pb-6 md:mx-auto md:max-w-3xl">
      <PageHeader title="Entenda o sinal" back />
      <Panel className={a.severity === "critical" ? "border-gas/50 bg-gas/5" : "border-power/30"}>
        <div className="flex items-center gap-3">
          <ModuleIcon module={a.module} />
          <span className={`text-xs font-semibold tnum ${MODULE_META[a.module].text}`}>
            {a.resolved ? "RESOLVIDO" : a.severity === "critical" ? "CRÍTICO" : "ALERTA"} •{" "}
            {a.timestamp}
          </span>
        </div>
        <h2 className="mt-4 text-xl font-semibold">{a.title}</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{a.description}</p>
      </Panel>
      <SectionTitle>Linha do tempo</SectionTitle>
      <ol className="ml-2 space-y-5 border-l border-border pl-5 py-2">
        {[
          {
            time: fmtClock(a.startMin),
            title:
              a.module === "aqua"
                ? "Fluxo contínuo começou"
                : a.module === "power"
                  ? "Consumo começou a subir"
                  : "Primeiro sinal anormal",
            body:
              a.module === "aqua"
                ? "1,8 L/min em um horário de pouco uso."
                : a.module === "power"
                  ? "Potência acima do esperado para este horário."
                  : "O sensor identificou presença anormal de gás.",
          },
          {
            time: a.timestamp,
            title:
              a.module === "gas" ? "Alerta crítico · sirene acionada" : "Padrão anormal confirmado",
            body:
              a.module === "aqua"
                ? "Não parece uma descarga ou um uso rápido."
                : a.module === "power"
                  ? "Desvio sustentado acima do seu limite."
                  : "Ventile o ambiente e saia para um local seguro.",
          },
          {
            time: a.resolved ? (a.resolvedClock ?? "Fim") : "Agora",
            title: a.resolved ? "Evento encerrado" : `${impact.minutes} min de acompanhamento`,
            body: a.resolved ? a.estimatedSavingsText : impact.text,
          },
        ].map((item, i) => (
          <li key={i} className="relative">
            <span
              className={`absolute -left-[26px] top-1 size-2.5 rounded-full ${i === 2 ? "bg-brand" : "bg-border"}`}
            />
            <p className="tnum text-xs text-brand">{item.time}</p>
            <p className="mt-1 text-sm font-medium">{item.title}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.body}</p>
          </li>
        ))}
      </ol>
      <SectionTitle>O sinal × o padrão</SectionTitle>
      <ConsumptionChart module={a.module} data={data} />
      <div className="flex justify-center gap-4 text-[11px] text-muted-foreground">
        <span className={MODULE_META[a.module].text}>━ Leitura do sensor</span>
        <span>┄ Padrão esperado</span>
      </div>
      <SectionTitle>Ação antes do prejuízo</SectionTitle>
      <div className="divide-y divide-border">
        {a.recommendationSteps.map((step, i) => (
          <label key={step} className="flex min-h-14 cursor-pointer items-start gap-3 py-3">
            <input
              type="checkbox"
              checked={s.checklist[id]?.[i] ?? false}
              onChange={() => s.toggleCheck(id, i, a.recommendationSteps.length)}
              className="mt-0.5 size-5 min-h-0 shrink-0 accent-brand"
            />
            <span className="text-sm leading-5">{step}</span>
          </label>
        ))}
      </div>
      {a.module === "gas" && (
        <p className="my-4 flex gap-2 text-xs leading-5 text-gas">
          <ShieldAlert className="size-4 shrink-0" />
          Não substitui detector certificado. Em emergência, ligue 193.
        </p>
      )}
      {!a.resolved ? (
        <div className="mt-5 space-y-3">
          <Btn className="w-full" variant="ok" onClick={() => finish("resolved")}>
            <CheckCircle2 className="size-4" />
            Problema resolvido
          </Btn>
          <Btn className="w-full" variant="outline" onClick={() => finish("normal-use")}>
            Foi uso normal meu
          </Btn>
        </div>
      ) : (
        <div className="mt-5 flex items-center gap-2 text-sm text-ok">
          <CheckCircle2 className="size-5" /> {a.estimatedSavingsText}
        </div>
      )}
    </div>
  );
}
