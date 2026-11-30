import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, FileText, LockKeyhole, ShieldCheck, ChevronRight } from "lucide-react";
import { useNexo } from "@/store/nexo";
import {
  buildSeries,
  PAST_ALERTS,
  PERIOD_UNIT,
  savingsSummary,
  type PastAlert,
  type Period,
} from "@/lib/history";
import { MODULE_META, fmtNum, type ModuleKey } from "@/lib/format";
import { pageMeta } from "@/lib/meta";
import { Btn, Panel, SectionTitle, Segmented, Sheet } from "@/components/nexo/ui";
import { PageHeader, ModuleIcon, MODULES } from "@/components/nexo/shared";
import { ConsumptionChart } from "@/components/nexo/Chart";
export const Route = createFileRoute("/historico")({
  head: () =>
    pageMeta(
      "Histórico",
      "Consumo, padrões da casa e incidentes resolvidos de água, energia e gás.",
    ),
  component: History,
});
function History() {
  const s = useNexo();
  const [module, setModule] = useState<ModuleKey | "all">("all");
  const [period, setPeriod] = useState<Period>("weekly");
  const [past, setPast] = useState<PastAlert | null>(null);
  const today = useMemo(() => new Date(), []);
  const locked = period === "monthly" && !s.settings.plusDemo;
  const periodDays = period === "daily" ? 0 : period === "weekly" || locked ? 7 : 30;
  const visible = module === "all" ? MODULES : [module];
  const resolved = s.alerts.filter((a) => a.resolved && (module === "all" || a.module === module));
  const incidents = PAST_ALERTS.filter(
    (a) => (module === "all" || a.module === module) && a.daysAgo <= periodDays,
  );
  const savings = savingsSummary(
    s.alerts.filter((a) => a.resolved),
    PAST_ALERTS.filter((a) => a.daysAgo <= periodDays),
  );
  const pastForModule = PAST_ALERTS.filter((a) => module === "all" || a.module === module);
  const responseCount = pastForModule.length + resolved.length;
  const responseTotal =
    pastForModule.reduce((n, a) => n + a.responseMin, 0) +
    resolved.reduce(
      (n, a) => n + Math.max(0, ((a.resolvedAtMs ?? a.createdAtMs) - a.createdAtMs) / 60000),
      0,
    );
  const exportCSV = () => {
    const rows = [
      ["modulo", "periodo", "data", "consumo", "padrao"],
      ...visible.flatMap((m) =>
        buildSeries(m, period, { ...s.baseline, today }).map((p) => [
          MODULE_META[m].name,
          period,
          p.label,
          String(p.real ?? ""),
          String(p.baseline),
        ]),
      ),
    ];
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + rows.map((r) => r.join(";")).join("\n")], {
        type: "text/csv;charset=utf-8;",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexocasa-historico-${today.toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="animate-nx-fade px-5 pb-6 lg:mx-auto lg:max-w-5xl">
      <PageHeader
        title="Histórico"
        subtitle="Cada sinal conta uma história."
        action={<ShieldCheck className="size-6 text-brand" />}
      />
      <Segmented
        value={module}
        onChange={setModule}
        label="Módulo do histórico"
        options={[
          { value: "all", label: "Todos" },
          { value: "aqua", label: "Água" },
          { value: "power", label: "Energia" },
          { value: "gas", label: "Gás" },
        ]}
      />
      <div className="mt-3">
        <Segmented
          value={period}
          onChange={setPeriod}
          label="Período"
          options={[
            { value: "daily", label: "Diário" },
            { value: "weekly", label: "Semanal" },
            {
              value: "monthly",
              label: (
                <>Mensal {!s.settings.plusDemo && <LockKeyhole className="ml-1 inline size-3" />}</>
              ),
            },
          ]}
        />
      </div>
      {locked && (
        <div className="mt-4 rounded-lg border border-brand/30 bg-brand/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand">
            <LockKeyhole className="size-4" />
            Uma visão mais completa com NexoCasa+
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Os últimos 7 dias estão disponíveis. Libere o mês completo, relatórios e comparações na
            demonstração gratuita.
          </p>
          <Link
            to="/ajustes"
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand"
          >
            Conhecer NexoCasa+ <ChevronRight className="size-4" />
          </Link>
        </div>
      )}
      {visible.map((m) => (
        <section key={m} className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <ModuleIcon module={m} />
            <div>
              <h2 className="text-sm font-semibold">{MODULE_META[m].name}</h2>
              <p className="text-[10px] text-muted-foreground">
                {PERIOD_UNIT[m][period]} ·{" "}
                {locked
                  ? "Últimos 7 dias"
                  : period === "daily"
                    ? "Hoje, hora a hora"
                    : period === "weekly"
                      ? "Últimos 7 dias"
                      : "Últimos 30 dias"}
              </p>
            </div>
          </div>
          <ConsumptionChart
            module={m}
            period={period}
            onAlert={(id) => setPast(PAST_ALERTS.find((p) => p.id === id) ?? null)}
            {...(locked
              ? {
                  data: buildSeries(m, "monthly", { ...s.baseline, today }).slice(-7),
                }
              : {})}
          />
          <div className="flex justify-center gap-4 text-[10px] text-muted-foreground">
            <span className={MODULE_META[m].text}>━ Seu consumo</span>
            <span>┄ Média padrão da casa</span>
          </div>
        </section>
      ))}
      <SectionTitle>Prevenir fez a diferença</SectionTitle>
      <Panel>
        <div className="mb-4 flex items-center gap-2 text-xs text-brand">
          <ShieldCheck className="size-4" />
          Resumo de prevenção · este mês
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-display text-2xl tnum">
              {PAST_ALERTS.length + s.alerts.filter((a) => a.resolved).length}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">Alertas antecipados</p>
          </div>
          <div>
            <p className="font-display text-2xl tnum">
              {responseCount ? Math.round(responseTotal / responseCount) : 0}{" "}
              <span className="text-xs text-muted-foreground">min</span>
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">Tempo médio de resposta</p>
          </div>
        </div>
        <div className="mt-4 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">Estimativa de desperdício evitado</p>
          <p className="mt-2 text-sm text-ok">
            ~{savings.liters} litros · ~{fmtNum(savings.kwh)} kWh
          </p>
          {resolved.map((a) => (
            <p key={a.id} className="mt-1 text-xs text-ok">
              {a.estimatedSavingsText}
            </p>
          ))}
        </div>
      </Panel>
      <SectionTitle>Eventos resolvidos</SectionTitle>
      {resolved.map((a) => (
        <Link
          key={a.id}
          to="/evento/$id"
          params={{ id: a.id }}
          className="flex items-center gap-3 border-b border-border py-4"
        >
          <ModuleIcon module={a.module} />
          <div className="flex-1">
            <p className="text-xs font-medium">{a.title}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {a.timestamp} · {a.estimatedSavingsText}
            </p>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      ))}
      {incidents.map((a) => (
        <Btn
          key={a.id}
          variant="outline"
          className="w-full justify-start rounded-none border-x-0 border-t-0 px-0 py-4 text-left"
          onClick={() => setPast(a)}
        >
          <ModuleIcon module={a.module} />
          <span className="flex-1">
            <span className="block text-xs">{a.title}</span>
            <span className="mt-1 block text-[10px] font-normal text-muted-foreground">
              Há {a.daysAgo} dias · {a.time}
            </span>
            <span className="mt-1 block text-[10px] text-ok">{a.savings}</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Btn>
      ))}
      {!incidents.length && !resolved.length && (
        <p className="py-5 text-center text-sm text-muted-foreground">
          Nenhum incidente neste período. Tudo tranquilo.
        </p>
      )}
      {s.settings.plusDemo && (
        <div className="mt-5 grid grid-cols-2 gap-3 no-print">
          <Btn variant="outline" onClick={exportCSV}>
            <Download className="size-4" />
            Exportar CSV
          </Btn>
          <Btn variant="outline" onClick={() => window.print()}>
            <FileText className="size-4" />
            Exportar PDF
          </Btn>
        </div>
      )}
      <p className="mt-4 text-center text-[10px] text-muted-foreground">
        Dados ilustrativos da simulação.
      </p>
      <Sheet
        open={past !== null}
        onOpenChange={(v) => {
          if (!v) setPast(null);
        }}
        title="Evento resolvido"
      >
        {past && (
          <>
            <ModuleIcon module={past.module} />
            <h2 className="mt-3 text-lg font-semibold">{past.title}</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Há {past.daysAgo} dias, às {past.time} · {MODULE_META[past.module].name}
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm text-ok">
              <ShieldCheck className="size-4" />
              {past.savings}
            </p>
            <p className="my-3 text-xs text-muted-foreground">
              Resposta em {past.responseMin} minutos.
            </p>
            <Btn className="mb-4 w-full" variant="outline" onClick={() => setPast(null)}>
              Fechar
            </Btn>
          </>
        )}
      </Sheet>
    </div>
  );
}
