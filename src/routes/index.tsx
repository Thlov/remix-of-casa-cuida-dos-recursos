import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FlaskConical,
  ShieldCheck,
  ArrowUpRight,
  LockKeyhole,
  RotateCcw,
  Activity,
  Check,
  Clock3,
  Radio,
  Waves,
} from "lucide-react";
import { Logo } from "@/components/nexo/Logo";
import { Btn, LiveDot, Panel, SectionTitle, Sheet, StatusChip } from "@/components/nexo/ui";
import { DataMode, ModuleIcon, MODULES, WaitingTelemetry } from "@/components/nexo/shared";
import { ConsumptionChart } from "@/components/nexo/Chart";
import { useNexo, houseStatus } from "@/store/nexo";
import { MODULE_META, fmtNum, fmtClock, plural, type ModuleKey } from "@/lib/format";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/")({
  head: () =>
    pageMeta(
      "Painel de saúde da casa",
      "Água, energia e gás: sinais ao vivo, contexto e ações para proteger sua casa.",
    ),
  component: Home,
});
const ACCENT: Record<ModuleKey, string> = {
  aqua: "border-l-aqua",
  power: "border-l-power",
  gas: "border-l-gas",
};
const ALERT_BORDER: Record<ModuleKey, string> = {
  aqua: "border-aqua/40 bg-aqua/5",
  power: "border-power/40 bg-power/5",
  gas: "border-gas/40 bg-gas/5",
};

function Home() {
  const s = useNexo();
  const [scenarios, setScenarios] = useState(false);
  const [home, setHome] = useState(false);
  const [module, setModule] = useState<ModuleKey | null>(null);
  const active = s.alerts.filter((a) => !a.resolved);
  const status = houseStatus(s);
  const alert = active.find((a) => a.severity === "critical") ?? active[0];
  const waiting = s.mode === "real" && s.realLastMsgMs === null;
  const tone = status === "critical" ? "gas" : status === "warning" ? "power" : "ok";
  const others = active.length - 1;
  const watched = MODULES.filter((m) => s.modules[m].installed).length;
  const headline = waiting
    ? "Aguardando conexão"
    : status === "critical"
      ? "Emergência"
      : status === "warning"
        ? "Atenção"
        : "Casa protegida";
  const lastReading =
    s.mode === "real" && s.realLastMsgMs
      ? new Date(s.realLastMsgMs).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : fmtClock(s.clockMin);
  const reading = (m: ModuleKey) =>
    m === "aqua"
      ? fmtNum(s.modules.aqua.flowRateLpm)
      : m === "power"
        ? fmtNum(s.modules.power.currentWatts, 0)
        : fmtNum(s.modules.gas.ppm, 0);
  return (
    <div className="animate-nx-fade px-5 pb-6">
      <header className="flex items-center justify-between py-3 md:py-0">
        <div className="md:hidden">
          <Logo />
        </div>
        <div className="hidden md:block">
          <p className="font-display text-2xl font-semibold">Painel</p>
          <p className="mt-1 text-xs text-muted-foreground">Visão geral da sua casa</p>
        </div>
        <Btn
          variant="outline"
          className="size-11 px-0"
          aria-label="Testar cenários"
          title="Testar cenários"
          onClick={() => setScenarios(true)}
        >
          <FlaskConical className="size-5" />
        </Btn>
      </header>
      <div className="mb-6 flex items-center justify-between">
        <Btn
          variant="outline"
          className="min-h-11 border-0 px-0 text-xs text-muted-foreground"
          onClick={() => setHome(true)}
        >
          Minha Casa <ChevronDown className="size-3" />
        </Btn>
        <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <LiveDot tone="brand" />
          {s.mode === "sim" ? "SIMULAÇÃO AO VIVO" : "DISPOSITIVO REAL"}
          <span className="flex items-center gap-1 tnum">
            · <Clock3 className="size-3" />
            {fmtClock(s.clockMin)}
          </span>
        </span>
      </div>
      <p className="mb-1 text-xs text-muted-foreground">Sinais → contexto → ação.</p>
      <h1 className="text-[26px] font-semibold leading-tight">Como está sua casa?</h1>
      <div
        className={`mb-4 mt-3 flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${status === "critical" ? "border-gas/40 bg-gas/10 text-gas" : status === "warning" ? "border-power/30 bg-power/5 text-power" : "border-ok/25 bg-ok/5 text-ok"}`}
      >
        <span className="flex min-w-0 items-center gap-2 font-display text-sm font-semibold">
          <LiveDot tone={tone} />
          {headline}
          {!waiting && active.length > 0 && (
            <span className="font-sans text-xs font-normal opacity-80">
              · {plural(active.length, "alerta ativo", "alertas ativos")}
            </span>
          )}
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground tnum">
          {plural(watched, "módulo", "módulos")} · {lastReading}
        </span>
      </div>
      {waiting ? (
        <WaitingTelemetry />
      ) : alert ? (
        <Panel
          className={`relative mb-5 ${alert.severity === "critical" ? "border-gas/50 bg-gas/10 animate-nx-siren" : ALERT_BORDER[alert.module]}`}
        >
          <div className="mb-3 flex items-center gap-3">
            <ModuleIcon module={alert.module} />
            <span className={`text-xs font-semibold tnum ${MODULE_META[alert.module].text}`}>
              {alert.severity === "critical" ? "CRÍTICO" : "ALERTA"} • {alert.timestamp}
            </span>
          </div>
          <h2 className="text-lg font-semibold">{alert.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{alert.description}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              to="/evento/$id"
              params={{ id: alert.id }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-primary-foreground"
            >
              Ver detalhes <ArrowUpRight className="size-4" />
            </Link>
            <Btn variant="outline" onClick={() => s.resolveAlert(alert.id, "resolved")}>
              Já verifiquei <Check className="size-4" />
            </Btn>
          </div>
          {others > 0 && (
            <Link
              to="/historico"
              className="mt-3 inline-flex min-h-11 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              +{plural(others, "outro alerta", "outros alertas")}{" "}
              <ChevronRight className="size-3" />
            </Link>
          )}
        </Panel>
      ) : (
        <Panel className="relative overflow-hidden border-ok/25 bg-ok/5 py-5">
          <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold text-ok">
            <ShieldCheck className="size-4" /> CASA PROTEGIDA
          </div>
          <h2 className="max-w-[260px] text-xl font-semibold">Casa dentro do padrão</h2>
          <p className="mt-2 max-w-[265px] text-xs leading-5 text-muted-foreground">
            Sem fluxo inesperado, energia equilibrada e nenhum sinal anormal de gás.
          </p>
          <ShieldCheck className="absolute -right-3 bottom-3 size-24 text-ok/10" />
          <div className="mt-5 flex gap-4 border-t border-ok/15 pt-3 text-[10px] text-ok">
            {MODULES.filter((m) => s.modules[m].installed).map((m) => (
              <span key={m} className="flex items-center gap-1">
                <Check className="size-3" />
                {MODULE_META[m].short}
              </span>
            ))}
          </div>
        </Panel>
      )}
      <SectionTitle
        action={
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Activity className="size-3" /> Atualização ao vivo
          </span>
        }
      >
        Seus módulos
      </SectionTitle>
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 xl:grid-cols-3">
        {MODULES.map((m) => {
          const installed = s.modules[m].installed;
          const normal = s.modules[m].status === "normal";
          return (
            <button
              key={m}
              onClick={() => setModule(m)}
              aria-label={`Abrir ${MODULE_META[m].name}`}
              className={`group block w-full rounded-2xl border border-l-4 border-border bg-surface p-4 text-left transition-colors hover:border-brand/40 ${installed ? ACCENT[m] : "border-l-border opacity-70"}`}
            >
              <div className="flex items-center gap-3">
                <ModuleIcon module={m} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">{MODULE_META[m].name}</h3>
                  <p
                    className={`mt-1 text-[11px] ${normal ? "text-muted-foreground" : MODULE_META[m].text}`}
                  >
                    {!installed
                      ? "Ainda não instalado"
                      : waiting
                        ? "Aguardando sensor"
                        : m === "aqua"
                          ? normal
                            ? "Sem fluxo inesperado"
                            : "Fluxo contínuo detectado"
                          : m === "power"
                            ? normal
                              ? "Dentro do padrão"
                              : `+${fmtNum(s.modules.power.deltaPercent, 0)}% acima do padrão`
                            : s.modules.gas.sirenActive
                              ? "ATENÇÃO · Sirene acionada"
                              : "Ambiente seguro · Sirene armada"}
                  </p>
                </div>
                <StatusChip tone={!installed ? "muted" : waiting ? "muted" : normal ? "ok" : m}>
                  {!installed
                    ? "Não instalado"
                    : waiting
                      ? "Aguardando"
                      : normal
                        ? "Normal"
                        : "Alerta"}
                </StatusChip>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </div>
              {installed ? (
                <div className="mt-4 flex items-end justify-between gap-4">
                  <div className="tnum font-display">
                    <span className="text-[28px] font-medium">{waiting ? "—" : reading(m)}</span>
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {m === "aqua" ? "L/min" : m === "power" ? "W" : "ppm"}
                    </span>
                  </div>
                  <div className="flex w-[112px] flex-col items-end gap-2">
                    {m === "aqua" ? (
                      <div className="flex h-5 items-end gap-1">
                        {[3, 5, 3, 2, 7, 16, 12, 4, 3, 8, 18, 11, 5, 2].map((v, i) => (
                          <span
                            key={i}
                            className={`w-1 rounded-sm bg-aqua/60 ${s.modules.aqua.flowRateLpm > 0 ? "animate-nx-pulse" : ""}`}
                            style={{
                              height: Math.max(
                                2,
                                Math.min(20, v * (0.3 + s.modules.aqua.flowRateLpm / 3)),
                              ),
                            }}
                          />
                        ))}
                      </div>
                    ) : m === "power" ? (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-power/15">
                        <div
                          className="h-full rounded-full bg-power transition-[width] duration-700"
                          style={{
                            width: `${Math.min(100, Math.max(8, 75 + s.modules.power.deltaPercent))}%`,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                          <span
                            key={v}
                            className={`size-1.5 rounded-full ${s.modules.gas.sirenActive ? "bg-gas animate-nx-pulse" : v < 3 ? "bg-ok" : "bg-border"}`}
                          />
                        ))}
                      </div>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {m === "aqua"
                        ? `${fmtNum(s.modules.aqua.dailyLiters, 0)} L hoje`
                        : m === "power"
                          ? `${fmtNum(s.modules.power.dailyKwh)} kWh hoje`
                          : "Monitoramento contínuo"}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-brand/40 px-3 text-xs font-semibold text-brand">
                  <LockKeyhole className="size-4" />
                  Adicionar módulo <ArrowUpRight className="ml-auto size-4" />
                </div>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-5 text-center text-[10px] text-muted-foreground">
        NexoCasa · Cuidado que começa antes do prejuízo.
      </p>
      <Sheet open={home} onOpenChange={setHome} title="Seus imóveis">
        <Btn
          variant="outline"
          className="mb-3 w-full justify-between"
          onClick={() => setHome(false)}
        >
          Minha Casa <Check className="size-4 text-brand" />
        </Btn>
        <Btn disabled variant="outline" className="mb-4 w-full">
          + Adicionar imóvel — em breve
        </Btn>
      </Sheet>
      <Sheet
        open={scenarios}
        onOpenChange={setScenarios}
        title="Simulador em Tempo Real (Demo)"
        description="Sinais da casa, acontecendo agora."
      >
        <DataMode />
        <div className="my-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>Relógio da casa</span>
          <span className="tnum text-lg text-foreground">{fmtClock(s.clockMin)}</span>
        </div>
        {MODULES.map((m) => (
          <Btn
            key={m}
            variant="outline"
            className="mb-2 w-full justify-start py-3 text-left"
            disabled={s.mode === "real" || !s.modules[m].installed}
            onClick={() => {
              s.trigger(m);
              setScenarios(false);
            }}
          >
            <ModuleIcon module={m} />
            <span className="flex-1">
              <span className="block text-xs">
                {m === "aqua"
                  ? "Vazamento silencioso de água"
                  : m === "power"
                    ? "Pico de energia +8%"
                    : "Vazamento de gás + sirene"}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {m === "aqua" ? "03:18" : m === "power" ? "19:45" : "21:10"} · {MODULE_META[m].name}
              </span>
            </span>
            <ChevronRight className="size-4" />
          </Btn>
        ))}
        <Btn
          variant="ghost"
          className="my-3 w-full"
          onClick={() => {
            s.trigger("normal");
            setScenarios(false);
          }}
        >
          <RotateCcw className="size-4" />
          Restaurar tudo normal
        </Btn>
      </Sheet>
      <Sheet
        open={module !== null}
        onOpenChange={(o) => {
          if (!o) setModule(null);
        }}
        title={module ? MODULE_META[module].name : "Módulo"}
      >
        {module &&
          (s.modules[module].installed ? (
            <>
              <ModuleIcon module={module} large />
              <p className="my-4 font-display text-3xl tnum">
                {waiting ? "—" : reading(module)}{" "}
                <span className="text-sm text-muted-foreground">
                  {module === "aqua" ? "L/min" : module === "power" ? "W" : "ppm"}
                </span>
              </p>
              <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-surface-2 p-3">
                  <p className="text-muted-foreground">Hoje</p>
                  <p className="mt-1 font-display text-base tnum">
                    {module === "aqua"
                      ? `${fmtNum(s.modules.aqua.dailyLiters, 0)} L`
                      : module === "power"
                        ? `${fmtNum(s.modules.power.dailyKwh)} kWh`
                        : `${fmtNum(s.modules.gas.ppm, 0)} ppm`}
                  </p>
                </div>
                <div className="rounded-xl bg-surface-2 p-3">
                  <p className="text-muted-foreground">Padrão da casa</p>
                  <p className="mt-1 font-display text-base tnum">
                    {module === "aqua"
                      ? `${fmtNum(s.modules.aqua.baselineLiters, 0)} L/dia`
                      : module === "power"
                        ? `${s.modules.power.deltaPercent > 0 ? "+" : ""}${fmtNum(s.modules.power.deltaPercent, 0)}% agora`
                        : "Ambiente seguro"}
                  </p>
                </div>
              </div>
              <p className="mb-4 text-xs text-muted-foreground">
                Últimas 24 horas · consumo e padrão da casa
              </p>
              <ConsumptionChart module={module} />
              <div className="my-4 flex gap-4 text-xs text-muted-foreground">
                <span className={MODULE_META[module].text}>━ Seu consumo</span>
                <span>┄ Padrão da casa</span>
              </div>
              <Btn variant="outline" className="mb-3 w-full" onClick={() => setModule(null)}>
                Fechar
              </Btn>
            </>
          ) : (
            <>
              <p className="mb-5 text-sm text-muted-foreground">
                Comece por uma dor. Expanda depois.
              </p>
              <Link
                to="/modulos"
                onClick={() => setModule(null)}
                className="mb-4 flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-primary-foreground"
              >
                Adicionar módulo <ArrowUpRight className="ml-2 size-4" />
              </Link>
            </>
          ))}
      </Sheet>
    </div>
  );
}
