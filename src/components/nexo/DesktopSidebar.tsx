import { Link, useRouterState } from "@tanstack/react-router";
import { Cpu, Download, History, Home, Settings } from "lucide-react";
import { Logo } from "./Logo";
import { LiveDot } from "./ui";
import { houseStatus, useNexo } from "@/store/nexo";
import { useInstall } from "@/hooks/use-install";
import { MODULE_META, plural } from "@/lib/format";
import { MODULES } from "./shared";

const NAV = [
  { to: "/", label: "Início", icon: Home },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/modulos", label: "Módulos", icon: Cpu },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

export function DesktopSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const s = useNexo();
  const installed = useInstall((state) => state.installed);
  const status = houseStatus(s);
  const active = s.alerts.filter((alert) => !alert.resolved);
  const waiting = s.mode === "real" && s.realLastMsgMs === null;
  const tone = status === "critical" ? "gas" : status === "warning" ? "power" : "ok";
  const headline = waiting
    ? "Aguardando conexão"
    : status === "critical"
      ? "Emergência"
      : status === "warning"
        ? "Atenção"
        : "Casa protegida";
  const watched = MODULES.filter((module) => s.modules[module].installed).length;

  return (
    <aside className="hidden h-dvh w-[248px] shrink-0 flex-col border-r border-border bg-background/60 px-4 py-6 md:flex">
      <Link to="/" className="mb-8 inline-flex min-h-11 items-center px-2" aria-label="NexoCasa">
        <Logo size={34} />
      </Link>

      <nav aria-label="Navegação principal" className="space-y-1">
        {NAV.map(({ to, label, icon: Icon }) => {
          const isActive =
            to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-surface-2 text-foreground"
                  : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground"
              }`}
            >
              <Icon className={`size-5 ${isActive ? "text-brand" : ""}`} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-border bg-surface p-3">
          <p className="flex items-center gap-2 text-xs font-semibold">
            <LiveDot tone={tone} />
            {headline}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {plural(active.length, "alerta ativo", "alertas ativos")} ·{" "}
            {plural(watched, "módulo", "módulos")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
            {MODULES.filter((module) => s.modules[module].installed).map((module) => (
              <span key={module} className={MODULE_META[module].text}>
                {MODULE_META[module].short}
              </span>
            ))}
          </div>
        </div>

        {!installed && (
          <Link
            to="/baixar"
            className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <Download className="size-5" aria-hidden />
            Instalar app
          </Link>
        )}
        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
          NexoCasa · Cuidado que começa antes do prejuízo.
        </p>
      </div>
    </aside>
  );
}
