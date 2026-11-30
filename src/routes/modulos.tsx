import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Plus,
  Wifi,
  Check,
  Signal,
  Radio,
  BellRing,
  LoaderCircle,
  ChevronRight,
  ScanLine,
  Cpu,
} from "lucide-react";
import { toast } from "sonner";
import { useNexo } from "@/store/nexo";
import { fmtNum, beep, MODULE_META, type ModuleKey } from "@/lib/format";
import { pageMeta } from "@/lib/meta";
import { Btn, Panel, SectionTitle, Sheet } from "@/components/nexo/ui";
import { MODULES, ModuleIcon, PageHeader } from "@/components/nexo/shared";
export const Route = createFileRoute("/modulos")({
  head: () =>
    pageMeta(
      "Módulos",
      "Gerencie seus sensores ESP32, teste a comunicação e adicione módulos à sua casa.",
    ),
  component: Modules,
});
function Modules() {
  const s = useNexo();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ModuleKey>("aqua");
  const [step, setStep] = useState(1);
  const [network, setNetwork] = useState(false);
  const [searching, setSearching] = useState(false);
  const [remaining, setRemaining] = useState(30);
  const [ping, setPing] = useState<ModuleKey | null>(null);
  const [siren, setSiren] = useState(false);
  const complete = () => {
    s.setInstalled(selected, true);
    setOpen(false);
    toast.success(`${MODULE_META[selected].name} pareado`, {
      description: "Módulo calibrado e pronto para cuidar da casa.",
    });
  };
  useEffect(() => {
    if (!open || step !== 3) return;
    if (remaining === 0) {
      s.setInstalled(selected, true);
      setOpen(false);
      toast.success(`${MODULE_META[selected].name} pronto para usar`);
      return;
    }
    const t = setTimeout(() => setRemaining((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [open, step, remaining, selected, s.setInstalled]);
  const start = (m?: ModuleKey) => {
    setSelected(m ?? "aqua");
    setStep(m ? 2 : 1);
    setNetwork(false);
    setSearching(false);
    setRemaining(30);
    setOpen(true);
  };
  const test = (m: ModuleKey) => {
    if (s.mode === "real") {
      toast.info("Teste demonstrativo indisponível", {
        description: "A conexão real pode ser testada em Ajustes.",
      });
      return;
    }
    setPing(m);
    setTimeout(() => {
      setPing(null);
      toast.success(`${MODULE_META[m].name} respondeu em 84 ms`);
    }, 850);
  };
  const ring = () => {
    if (s.mode === "real") {
      toast.info("Comando de sirene requer integração com o ESP32");
      return;
    }
    beep(600);
    setSiren(true);
    setTimeout(() => setSiren(false), 2000);
    toast.success("Teste de sirene executado", {
      description: "Som e indicação visual de demonstração.",
    });
  };
  return (
    <div className="animate-nx-fade px-5 pb-6 lg:mx-auto lg:max-w-5xl">
      <PageHeader
        title="Módulos"
        subtitle="Pequenos sensores. Grandes cuidados."
        action={
          <Btn
            variant="outline"
            className="size-11 px-0"
            aria-label="Adicionar módulo"
            onClick={() => start()}
          >
            <Plus className="size-5" />
          </Btn>
        }
      />
      <div className="mb-5 flex items-center justify-between text-xs text-muted-foreground">
        <span>{MODULES.filter((m) => s.modules[m].installed).length} módulos na Minha Casa</span>
        <span className="flex items-center gap-1 text-brand">
          <Radio className="size-3" />
          {s.mode === "sim" ? "Demo" : "ESP32"}
        </span>
      </div>
      <div className="space-y-4">
        {MODULES.filter((m) => s.modules[m].installed).map((m) => (
          <Panel key={m} className={m === "gas" && siren ? "border-gas animate-nx-siren" : ""}>
            <div className="flex items-center gap-3">
              <ModuleIcon module={m} />
              <div className="flex-1">
                <h2 className="text-sm font-semibold">{MODULE_META[m].name}</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  ESP32 ·{" "}
                  {m === "aqua"
                    ? "Entrada de água"
                    : m === "power"
                      ? "Quadro de energia"
                      : "Cozinha"}
                </p>
              </div>
              <span
                className={`text-[10px] ${s.mode === "sim" || s.realLastMsgMs ? "text-ok" : "text-muted-foreground"}`}
              >
                {s.mode === "sim" ? "Online · demo" : s.realLastMsgMs ? "Conectado" : "Aguardando"}
              </span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <dt className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Wifi className="size-3" />
                  Sinal Wi-Fi
                </dt>
                <dd className="mt-1 flex items-center gap-2 text-xs tnum">
                  {s.devices[m].rssi} dBm <Signal className="size-4 text-ok" />
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">Última sincronização</dt>
                <dd className="mt-1 text-xs tnum">
                  {s.mode === "real" && !s.realLastMsgMs
                    ? "Sem dados"
                    : `Há ${s.devices[m].lastSyncMs ? Math.max(0, Math.round((Date.now() - s.devices[m].lastSyncMs) / 1000)) : 0} segundos`}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">Firmware</dt>
                <dd className="mt-1 text-xs">{s.devices[m].firmware}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">Conexão</dt>
                <dd className="mt-1 text-xs">
                  {s.mode === "sim" ? "Wi-Fi / Cloud · simulados" : "Telemetria externa"}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              <Btn
                variant="outline"
                className="flex-1 px-2 text-xs"
                disabled={ping === m}
                onClick={() => test(m)}
              >
                {ping === m ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Radio className="size-4" />
                )}
                {ping === m ? "Buscando resposta…" : "Testar comunicação"}
              </Btn>
              {m === "gas" && (
                <Btn variant="outline" className="px-2 text-xs" onClick={ring}>
                  <BellRing className="size-4 text-gas" />
                  Testar sirene
                </Btn>
              )}
            </div>
          </Panel>
        ))}
      </div>
      <SectionTitle>Expansão da casa</SectionTitle>
      <h2 className="mb-2 text-xl font-semibold">
        Comece por uma dor.
        <br />
        <span className="text-brand">Expanda depois.</span>
      </h2>
      <p className="mb-4 text-xs leading-5 text-muted-foreground">
        Cada módulo cuida de uma parte da sua casa.
      </p>
      {MODULES.filter((m) => !s.modules[m].installed).map((m) => (
        <Panel key={m} className="mb-3">
          <div className="flex gap-3">
            <ModuleIcon module={m} />
            <div>
              <h3 className="text-sm font-semibold">{MODULE_META[m].name}</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {m === "aqua"
                  ? "Conta alta e vazamentos silenciosos? Identifique fluxo fora do padrão."
                  : m === "power"
                    ? "Picos de consumo e aparelhos esquecidos? Entenda sua energia."
                    : "Mais tranquilidade na cozinha com sinais de presença anormal de gás."}
              </p>
            </div>
          </div>
          <Btn variant="outline" className="mt-4 w-full text-brand" onClick={() => start(m)}>
            <Plus className="size-4" />
            Adicionar à minha casa
          </Btn>
        </Panel>
      ))}
      {MODULES.every((m) => s.modules[m].installed) && (
        <div className="flex items-center gap-3 border-t border-border py-4 text-xs text-muted-foreground">
          <Check className="size-4 text-ok" />
          Sua casa já conta com os três módulos.
        </div>
      )}
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Adicionar módulo"
        description={`Etapa ${step} de 3 · ${step === 1 ? "Escolha o cuidado" : step === 2 ? "Conecte o dispositivo" : "Calibração inicial"}`}
      >
        <div className="mb-5 flex gap-2">
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-border"}`}
            />
          ))}
        </div>
        {step === 1 ? (
          <>
            {MODULES.map((m) => (
              <Btn
                key={m}
                variant="outline"
                className="mb-3 w-full justify-start py-3"
                onClick={() => {
                  setSelected(m);
                  setStep(2);
                }}
              >
                <ModuleIcon module={m} />
                <span className="flex-1 text-left">{MODULE_META[m].name}</span>
                <ChevronRight className="size-4" />
              </Btn>
            ))}
          </>
        ) : step === 2 ? (
          <>
            <div className="mb-4 flex items-center gap-3">
              <ModuleIcon module={selected} />
              <div>
                <p className="text-sm font-semibold">{MODULE_META[selected].name}</p>
                <p className="text-xs text-muted-foreground">Pareamento de demonstração</p>
              </div>
            </div>
            <div className="flex justify-center rounded-lg bg-foreground p-4">
              <QRCodeSVG
                value={`WIFI:T:WPA;S:NexoCasa-ESP32-${selected};P:demonstracao;;`}
                size={132}
                bgColor="var(--foreground)"
                fgColor="var(--background)"
              />
            </div>
            <Btn
              className="mt-4 w-full"
              variant="outline"
              disabled={searching}
              onClick={() => {
                setSearching(true);
                setTimeout(() => {
                  setSearching(false);
                  setNetwork(true);
                  toast.success("Rede do ESP32 encontrada");
                }, 1200);
              }}
            >
              {searching ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Wifi className="size-4" />
              )}
              {network
                ? "NexoCasa-ESP32 · conectado na demo"
                : searching
                  ? "Buscando rede…"
                  : "Buscar rede do ESP32"}
            </Btn>
            <Btn
              className="my-4 w-full"
              disabled={!network}
              onClick={() => {
                setStep(3);
                setRemaining(30);
              }}
            >
              Iniciar calibração <ChevronRight className="size-4" />
            </Btn>
          </>
        ) : (
          <div className="pb-4 text-center">
            <Cpu className="mx-auto size-10 text-brand" />
            <p className="mt-4 text-sm">Aprendendo o zero da sua casa</p>
            <p className="my-5 font-display text-5xl text-brand tnum">
              {remaining}
              <span className="ml-1 text-lg">s</span>
            </p>
            <progress
              value={30 - remaining}
              max={30}
              className="h-2 w-full accent-brand"
              aria-label="Progresso de calibração"
            />
            <Btn variant="outline" className="mt-6 w-full" onClick={complete}>
              Pular na demo <ChevronRight className="size-4" />
            </Btn>
          </div>
        )}
      </Sheet>
    </div>
  );
}
