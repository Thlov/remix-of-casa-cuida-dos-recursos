import { Link, useRouterState } from "@tanstack/react-router";
import { History, Home, Cpu, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Início", icon: Home },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/modulos", label: "Módulos", icon: Cpu },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

export function TabBar({ className }: { className?: string }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav
      aria-label="Navegação principal"
      className={cn(
        "no-print sticky bottom-0 z-30 grid grid-cols-4 border-t border-border bg-background/90 pb-safe backdrop-blur-md",
        className,
      )}
    >
      {TABS.map(({ to, label, icon: Icon }) => {
        const active =
          to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
        return (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            aria-current={active ? "page" : undefined}
            className="flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-brand"
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
