import { Droplets, Flame, Zap, ArrowLeft, Radio } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useNexo } from "@/store/nexo";
import { MODULE_META, type ModuleKey } from "@/lib/format";
import { Segmented } from "./ui";
export const MODULES: ModuleKey[] = ["aqua", "power", "gas"];
export const MODULE_ICONS = { aqua: Droplets, power: Zap, gas: Flame };
export function ModuleIcon({ module, large = false }: { module: ModuleKey; large?: boolean }) {
  const Icon = MODULE_ICONS[module];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl ${{ aqua: "bg-aqua/10", power: "bg-power/10", gas: "bg-gas/10" }[module]} ${MODULE_META[module].text} ${large ? "size-12" : "size-10"}`}
    >
      <Icon className={large ? "size-6" : "size-5"} />
    </span>
  );
}
export function PageHeader({
  title,
  subtitle,
  back = false,
  action,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      {" "}
      <div>
        {back && (
          <Link
            to="/"
            className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"
          >
            <ArrowLeft className="size-4" /> Início
          </Link>
        )}
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
export function DataMode() {
  const mode = useNexo((s) => s.mode);
  const setMode = useNexo((s) => s.setMode);
  return (
    <Segmented
      value={mode}
      onChange={setMode}
      label="Modo de dados"
      options={[
        { value: "sim", label: "Simulação" },
        { value: "real", label: "Dispositivo real" },
      ]}
    />
  );
}
export function WaitingTelemetry() {
  return (
    <div className="my-4 flex items-center gap-3 rounded-lg border border-border bg-surface p-4">
      <Radio className="size-6 shrink-0 text-brand" />
      <div>
        <p className="text-sm font-medium">Aguardando telemetria do ESP32…</p>
        <p className="mt-1 text-xs text-muted-foreground">Conecte seu dispositivo em Ajustes.</p>
      </div>
    </div>
  );
}
