import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toast } from "sonner";
import { fmtClock, fmtNum, nowMinutes, parseHHMM, vibrate, type ModuleKey } from "@/lib/format";
import { aquaBaselineHour, powerBaselineWatts, AQUA_DAILY_BASE } from "@/lib/history";
import { sendNotification } from "@/lib/notifications";
import type { RealConfig, TelemetryMessage } from "@/lib/telemetry";

export type Severity = "warning" | "critical";
export type Alert = {
  id: string;
  module: ModuleKey;
  severity: Severity;
  timestamp: string; // "03:18"
  startMin: number; // minute of day when the anomaly began
  alertMin: number; // minute of day when the alert was issued
  title: string;
  description: string;
  recommendationSteps: string[];
  resolved: boolean;
  resolution?: "resolved" | "normal-use";
  resolvedClock?: string;
  estimatedSavingsText: string;
  estimatedSavingsValue?: number;
  estimatedSavingsUnit?: "L" | "kWh";
  createdAtMs: number;
  resolvedAtMs?: number;
  dateMs: number;
};

export type Settings = {
  aquaDayMin: number;
  aquaNightMin: number;
  nightStart: string;
  nightEnd: string;
  powerThreshold: number;
  powerGoalKwh: number;
  notifCritical: boolean;
  notifDaily: boolean;
  notifNight: boolean;
  plusDemo: boolean;
  pilotAquaOnly: boolean;
  real: RealConfig;
};

type Scenario = {
  module: ModuleKey;
  startMin: number;
  elapsed: number;
  alertId?: string;
  phase: "active" | "decay";
  noticeShown?: boolean;
} | null;

type Device = { rssi: number; lastSyncMs: number; firmware: string };

export type State = {
  mode: "sim" | "real";
  clockMin: number;
  clockSimulated: boolean;
  scenario: Scenario;
  shortUseLeft: number;
  modules: {
    aqua: {
      installed: boolean;
      online: boolean;
      status: "normal" | "alert";
      flowRateLpm: number;
      dailyLiters: number;
      baselineLiters: number;
    };
    power: {
      installed: boolean;
      online: boolean;
      status: "normal" | "warning";
      currentWatts: number;
      deltaPercent: number;
      dailyKwh: number;
    };
    gas: {
      installed: boolean;
      online: boolean;
      status: "normal" | "critical";
      ppm: number;
      sirenActive: boolean;
    };
  };
  devices: Record<ModuleKey, Device>;
  realLastMsgMs: number | null;
  alerts: Alert[];
  checklist: Record<string, boolean[]>;
  baseline: { aquaFactor: number; powerFactor: number };
  settings: Settings;
  lastSummaryDay: string | null;
  // actions
  tick: () => void;
  trigger: (s: ModuleKey | "normal") => void;
  resolveAlert: (id: string, how: "resolved" | "normal-use") => void;
  toggleCheck: (id: string, idx: number, total: number) => void;
  setSettings: (p: Partial<Settings>) => void;
  setMode: (m: "sim" | "real") => void;
  setInstalled: (m: ModuleKey, v: boolean) => void;
  applyTelemetry: (m: TelemetryMessage) => void;
  resetDemo: () => void;
};

export const STEPS: Record<ModuleKey, string[]> = {
  aqua: [
    "Verifique torneiras pingando ou abertas.",
    "Confira válvulas de descarga e caixa acoplada.",
    "Observe o hidrômetro com os registros internos fechados.",
  ],
  power: [
    "Verifique aparelhos em standby (TV, carregadores, ar-condicionado).",
    "Desligue aparelhos de alto consumo que não estejam em uso.",
    "Confira chuveiro elétrico, forno e ferro de passar.",
  ],
  gas: [
    "Abra portas e janelas para ventilar o ambiente.",
    "Não acione interruptores elétricos nem acenda chamas.",
    "Se for seguro, feche o registro do botijão ou do gás.",
    "Saia do local e acione a distribuidora ou os Bombeiros (193).",
  ],
};

const COPY: Record<ModuleKey, { title: string; description: string; severity: Severity }> = {
  aqua: {
    title: "Possível vazamento silencioso",
    description: "Detectamos fluxo contínuo fora do padrão. Verifique torneiras e tubulações.",
    severity: "warning",
  },
  power: {
    title: "Consumo acima do padrão",
    description:
      "Consumo 8% acima do padrão esperado para este horário. Possível aparelho ligado em standby ou pico contínuo.",
    severity: "warning",
  },
  gas: {
    title: "Vazamento de gás na cozinha",
    description:
      "Presença anormal de gás detectada na cozinha. Sirene local acionada. Ventile o ambiente imediatamente.",
    severity: "critical",
  },
};

// Scenario start times (minute of day)
export const SCENARIO_START: Record<ModuleKey, number> = {
  aqua: 3 * 60 + 15,
  power: 19 * 60 + 42,
  gas: 21 * 60 + 8,
};
export const POWER_CONFIRM_MIN = 3; // minutes of sustained deviation before alerting
export const AQUA_LEAK_LPM = 1.8;
export const GAS_ALERT_PPM = 50;

export function isNight(min: number, s: Pick<Settings, "nightStart" | "nightEnd">) {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  const a = parseHHMM(s.nightStart);
  const b = parseHHMM(s.nightEnd);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

/** Minutes of continuous flow tolerated before alerting, given the clock. */
export function aquaThreshold(min: number, s: Settings) {
  return isNight(min, s) ? s.aquaNightMin : s.aquaDayMin;
}

/** Live elapsed minutes and estimated impact for an alert. */
export function alertImpact(a: Alert, st: Pick<State, "clockMin" | "modules" | "scenario">) {
  const live = !a.resolved && st.scenario?.alertId === a.id;
  const end = live ? st.clockMin : a.alertMin + 10;
  const minutes = Math.max(0, Math.floor(end - a.startMin));
  if (a.module === "aqua") {
    const liters = Math.round(minutes * AQUA_LEAK_LPM);
    return {
      minutes,
      value: liters,
      text: `~${liters} litros evitáveis`,
      savedText: `~${liters} litros evitados`,
    };
  }
  if (a.module === "power") {
    const kwh = (minutes / 60) * 0.031 * 24; // excess ~31 W extrapolated to the day
    return {
      minutes,
      value: kwh,
      text: `~${fmtNum(kwh, 2)} kWh excedentes`,
      savedText: `~${fmtNum(kwh, 2)} kWh evitados`,
    };
  }
  return {
    minutes,
    value: st.modules.gas.ppm,
    text: `${Math.round(st.modules.gas.ppm)} ppm agora`,
    savedText: "Ambiente ventilado e sirene desligada",
  };
}

export function houseStatus(s: Pick<State, "alerts">): "normal" | "warning" | "critical" {
  const active = s.alerts.filter((a) => !a.resolved);
  if (active.some((a) => a.severity === "critical")) return "critical";
  return active.length ? "warning" : "normal";
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const DEFAULT_SETTINGS: Settings = {
  aquaDayMin: 15,
  aquaNightMin: 3,
  nightStart: "00:00",
  nightEnd: "05:30",
  powerThreshold: 8,
  powerGoalKwh: 220,
  notifCritical: true,
  notifDaily: true,
  notifNight: true,
  plusDemo: false,
  pilotAquaOnly: false,
  real: {
    protocol: "mqtt",
    url: "wss://broker.exemplo.com:8884/mqtt",
    casaId: "minha-casa",
    intervalSec: 5,
  },
};

const DEFAULT_MODULES: State["modules"] = {
  aqua: {
    installed: true,
    online: true,
    status: "normal",
    flowRateLpm: 0,
    dailyLiters: 96,
    baselineLiters: AQUA_DAILY_BASE,
  },
  power: {
    installed: true,
    online: true,
    status: "normal",
    currentWatts: 340,
    deltaPercent: 0,
    dailyKwh: 5.2,
  },
  gas: { installed: true, online: true, status: "normal", ppm: 3, sirenActive: false },
};

const DEFAULT_DEVICES: State["devices"] = {
  aqua: { rssi: -61, lastSyncMs: 0, firmware: "v1.2.0" },
  power: { rssi: -57, lastSyncMs: 0, firmware: "v1.2.0" },
  gas: { rssi: -66, lastSyncMs: 0, firmware: "v1.1.3" },
};

export const useNexo = create<State>()(
  persist(
    (set, get) => ({
      mode: "sim",
      clockMin: 0,
      clockSimulated: false,
      scenario: null,
      shortUseLeft: 0,
      modules: DEFAULT_MODULES,
      devices: DEFAULT_DEVICES,
      realLastMsgMs: null,
      alerts: [],
      checklist: {},
      baseline: { aquaFactor: 1, powerFactor: 1 },
      settings: DEFAULT_SETTINGS,
      lastSummaryDay: null,

      tick: () => {
        const s = get();
        if (s.mode === "real") return;
        const clockMin = s.clockSimulated ? s.clockMin + 1 : nowMinutes();
        const hour = Math.floor((((clockMin % 1440) + 1440) % 1440) / 60);
        let scenario = s.scenario ? { ...s.scenario, elapsed: s.scenario.elapsed + 1 } : null;
        const aqua = { ...s.modules.aqua, baselineLiters: AQUA_DAILY_BASE * s.baseline.aquaFactor };
        const power = { ...s.modules.power };
        const gas = { ...s.modules.gas };
        let alerts = s.alerts;
        let shortUseLeft = s.shortUseLeft;
        let lastSummaryDay = s.lastSummaryDay;
        const newAlert = (module: ModuleKey, startMin: number): Alert => {
          const c = COPY[module];
          const desc =
            module === "power"
              ? c.description.replace("8%", `${Math.round(power.deltaPercent)}%`)
              : c.description;
          return {
            id: `${module}-${Date.now().toString(36)}`,
            module,
            severity: c.severity,
            timestamp: fmtClock(clockMin),
            startMin,
            alertMin: clockMin,
            title: c.title,
            description: desc,
            recommendationSteps: STEPS[module],
            resolved: false,
            estimatedSavingsText: "",
            createdAtMs: Date.now(),
            dateMs: Date.now(),
          };
        };

        // ---- Água
        if (scenario?.module === "aqua" && aqua.installed) {
          aqua.flowRateLpm =
            AQUA_LEAK_LPM + Math.min(0.6, scenario.elapsed * 0.02) + rnd(-0.05, 0.05);
          aqua.dailyLiters += aqua.flowRateLpm; // 1 simulated minute per tick
          const continuous = clockMin - scenario.startMin;
          if (!scenario.alertId && continuous >= aquaThreshold(clockMin, s.settings)) {
            const a = newAlert("aqua", scenario.startMin);
            alerts = [a, ...alerts];
            scenario.alertId = a.id;
            aqua.status = "alert";
            vibrate([120, 80, 120]);
            toast.warning(`Alerta NexoAqua • ${a.timestamp}`, { description: a.description });
            sendNotification(
              isNight(clockMin, s.settings) ? "night" : "daily",
              "NexoCasa • Água",
              a.description,
              s.settings,
            );
          }
        } else {
          if (shortUseLeft > 0) {
            shortUseLeft -= 1;
            aqua.flowRateLpm = rnd(4, 7);
          } else {
            aqua.flowRateLpm = 0;
            if (Math.random() < 0.025 && !s.clockSimulated) shortUseLeft = Math.floor(rnd(3, 7));
          }
          aqua.dailyLiters += aqua.flowRateLpm / 60;
        }

        // ---- Energia
        const expected = clamp(powerBaselineWatts(hour, s.baseline.powerFactor), 250, 450);
        if (scenario?.module === "power" && power.installed) {
          const exp = 389 * s.baseline.powerFactor;
          const target = exp * 1.08;
          const w = 390 + (target - 390) * Math.min(1, scenario.elapsed / 6) + rnd(-1.5, 1.5);
          power.currentWatts = w;
          power.deltaPercent = ((w - exp) / exp) * 100;
          const sustained = clockMin - scenario.startMin >= POWER_CONFIRM_MIN;
          if (!scenario.alertId && sustained) {
            if (power.deltaPercent >= s.settings.powerThreshold - 0.5) {
              const a = newAlert("power", scenario.startMin);
              alerts = [a, ...alerts];
              scenario.alertId = a.id;
              power.status = "warning";
              vibrate(100);
              toast.warning(`Aviso NexoPower • ${a.timestamp}`, { description: a.description });
              sendNotification("daily", "NexoCasa • Energia", a.description, s.settings);
            } else if (!scenario.noticeShown) {
              scenario.noticeShown = true;
              toast.info(
                `Desvio de +${Math.round(power.deltaPercent)}% abaixo do seu limite (+${s.settings.powerThreshold}%)`,
                {
                  description:
                    "Sem alerta. Ajuste a sensibilidade em Ajustes se quiser ser avisado.",
                },
              );
            }
          }
        } else {
          const w = clamp(
            power.currentWatts + (expected - power.currentWatts) * 0.08 + rnd(-6, 6),
            250,
            450,
          );
          power.currentWatts = w;
          power.deltaPercent = ((w - expected) / expected) * 100;
        }
        power.dailyKwh += power.currentWatts / 1000 / (s.clockSimulated ? 60 : 3600);

        // ---- Gás
        if (scenario?.module === "gas" && gas.installed) {
          if (scenario.phase === "active") {
            gas.ppm =
              3 +
              (420 - 3) * Math.min(1, scenario.elapsed / 20) +
              rnd(-4, 4) * Math.min(1, scenario.elapsed / 20);
            if (!scenario.alertId && gas.ppm >= GAS_ALERT_PPM) {
              const startMin = clockMin;
              const a = newAlert("gas", startMin - 1);
              alerts = [a, ...alerts];
              scenario.alertId = a.id;
              gas.status = "critical";
              gas.sirenActive = true;
              vibrate([300, 100, 300, 100, 300]);
              toast.error(`CRÍTICO NexoGas • ${a.timestamp}`, {
                description: a.description,
                duration: 8000,
              });
              sendNotification("critical", "NexoCasa • GÁS", a.description, s.settings);
            }
          } else {
            gas.ppm = Math.max(2, gas.ppm * 0.78);
            if (gas.ppm < 6) {
              scenario = null;
            }
          }
        } else {
          gas.ppm = clamp(gas.ppm + rnd(-0.6, 0.6), 0, 6);
        }

        // ---- devices
        const now = Date.now();
        const devices = { ...s.devices };
        (["aqua", "power", "gas"] as ModuleKey[]).forEach((m, i) => {
          const d = devices[m];
          if ((Math.floor(now / 1000) + i) % 3 === 0)
            devices[m] = {
              ...d,
              lastSyncMs: now,
              rssi: clamp(Math.round(d.rssi + rnd(-2, 2)), -80, -45),
            };
        });

        // One summary per day, after 20h, and only while the app is backgrounded.
        const todayKey = new Date().toDateString();
        if (s.settings.notifDaily && lastSummaryDay !== todayKey && new Date().getHours() >= 20) {
          const active = alerts.filter((a) => !a.resolved).length;
          const sent = sendNotification(
            "daily",
            "NexoCasa • Resumo do dia",
            `Água ${fmtNum(aqua.dailyLiters, 0)} L · Energia ${fmtNum(power.dailyKwh)} kWh · ${active} alerta(s) ativo(s)`,
            s.settings,
          );
          if (sent) lastSummaryDay = todayKey;
        }

        // return clock to real time when no scenario is running
        const clockSimulated = scenario !== null;
        set({
          clockMin: clockSimulated ? clockMin : nowMinutes(),
          clockSimulated,
          scenario,
          modules: { aqua, power, gas },
          alerts,
          shortUseLeft,
          devices,
          lastSummaryDay,
        });
      },

      trigger: (which) => {
        const s = get();
        if (which === "normal") {
          set((st) => ({
            scenario: null,
            clockSimulated: false,
            clockMin: nowMinutes(),
            alerts: st.alerts.filter((a) => a.resolved),
            modules: {
              aqua: { ...st.modules.aqua, status: "normal", flowRateLpm: 0 },
              power: { ...st.modules.power, status: "normal", currentWatts: 340, deltaPercent: 0 },
              gas: { ...st.modules.gas, status: "normal", ppm: 3, sirenActive: false },
            },
          }));
          toast.success("Casa restaurada para tudo normal");
          return;
        }
        if (!s.modules[which].installed) {
          toast.error("Módulo não instalado", {
            description: "Adicione o módulo em Módulos para testar este cenário.",
          });
          return;
        }
        if (s.mode === "real") {
          toast.info("Cenários funcionam no modo Simulação");
          return;
        }
        set((st) => ({
          scenario: { module: which, startMin: SCENARIO_START[which], elapsed: 0, phase: "active" },
          clockSimulated: true,
          clockMin: SCENARIO_START[which],
          alerts: st.alerts.filter((a) => a.resolved),
          modules: {
            aqua: { ...st.modules.aqua, status: "normal", flowRateLpm: 0 },
            power: { ...st.modules.power, status: "normal", currentWatts: 390, deltaPercent: 0 },
            gas: { ...st.modules.gas, status: "normal", ppm: 3, sirenActive: false },
          },
        }));
      },

      resolveAlert: (id, how) => {
        const s = get();
        const a = s.alerts.find((x) => x.id === id);
        if (!a || a.resolved) return;
        const impact = alertImpact(a, s);
        const live = s.scenario?.alertId === id;
        const saved = how === "normal-use" ? "Uso normal — padrão recalibrado" : impact.savedText;
        const savingsUnit =
          how === "resolved" && a.module === "aqua"
            ? ("L" as const)
            : how === "resolved" && a.module === "power"
              ? ("kWh" as const)
              : undefined;
        const resolved: Alert = {
          ...a,
          resolved: true,
          resolution: how,
          resolvedClock: fmtClock(s.clockMin),
          resolvedAtMs: Date.now(),
          estimatedSavingsText: saved,
          ...(savingsUnit
            ? { estimatedSavingsValue: impact.value, estimatedSavingsUnit: savingsUnit }
            : {}),
        };
        const modules = { ...s.modules };
        let scenario = s.scenario;
        if (a.module === "aqua")
          modules.aqua = { ...modules.aqua, status: "normal", flowRateLpm: 0 };
        if (a.module === "power")
          modules.power = {
            ...modules.power,
            status: "normal",
            currentWatts: 360,
            deltaPercent: 0,
          };
        if (a.module === "gas") {
          modules.gas = { ...modules.gas, status: "normal", sirenActive: false };
          scenario = live && scenario ? { ...scenario, phase: "decay" } : scenario;
        } else if (live) scenario = null;
        const baseline = { ...s.baseline };
        if (how === "normal-use") {
          if (a.module === "aqua") baseline.aquaFactor = +(baseline.aquaFactor * 1.05).toFixed(3);
          if (a.module === "power")
            baseline.powerFactor = +(baseline.powerFactor * 1.03).toFixed(3);
        }
        set({
          alerts: s.alerts.map((x) => (x.id === id ? resolved : x)),
          modules,
          scenario,
          baseline,
          clockSimulated: scenario !== null,
          clockMin: scenario ? s.clockMin : nowMinutes(),
        });
        vibrate([40, 40, 40]);
        if (how === "normal-use")
          toast.success("Padrão da casa recalibrado", {
            description: "Vamos considerar esse uso como normal daqui pra frente.",
          });
        else toast.success("Problema resolvido", { description: saved });
      },

      toggleCheck: (id, idx, total) =>
        set((st) => {
          const cur = st.checklist[id] ?? Array.from({ length: total }, () => false);
          const next = cur.map((v, i) => (i === idx ? !v : v));
          vibrate(15);
          return { checklist: { ...st.checklist, [id]: next } };
        }),

      setSettings: (p) =>
        set((st) => {
          const settings = { ...st.settings, ...p };
          const modules = { ...st.modules };
          if (p.pilotAquaOnly !== undefined) {
            modules.power = { ...modules.power, installed: !p.pilotAquaOnly };
            modules.gas = { ...modules.gas, installed: !p.pilotAquaOnly };
          }
          return { settings, modules };
        }),

      setMode: (mode) => {
        set({
          mode,
          scenario: mode === "real" ? null : get().scenario,
          realLastMsgMs: null,
          clockSimulated: false,
          clockMin: nowMinutes(),
        });
        toast.success(mode === "real" ? "Modo Dispositivo Real ativado" : "Modo Simulação ativado");
      },

      setInstalled: (m, v) =>
        set((st) => ({ modules: { ...st.modules, [m]: { ...st.modules[m], installed: v } } })),

      applyTelemetry: (msg) =>
        set((st) => {
          const modules = { ...st.modules };
          if (msg.module === "aqua")
            modules.aqua = {
              ...modules.aqua,
              flowRateLpm: msg.flowLpm,
              dailyLiters: msg.litersToday,
            };
          if (msg.module === "power") {
            const exp = powerBaselineWatts(new Date().getHours(), st.baseline.powerFactor);
            modules.power = {
              ...modules.power,
              currentWatts: msg.watts,
              dailyKwh: msg.kwhToday,
              deltaPercent: ((msg.watts - exp) / exp) * 100,
            };
          }
          if (msg.module === "gas")
            modules.gas = { ...modules.gas, ppm: msg.ppm, sirenActive: msg.siren };
          const devices = {
            ...st.devices,
            [msg.module]: {
              ...st.devices[msg.module],
              rssi: msg.rssi,
              lastSyncMs: Date.now(),
              firmware: msg.fw ?? st.devices[msg.module].firmware,
            },
          };
          return { modules, devices, realLastMsgMs: Date.now() };
        }),

      resetDemo: () => {
        set({
          mode: "sim",
          clockMin: nowMinutes(),
          clockSimulated: false,
          scenario: null,
          shortUseLeft: 0,
          modules: DEFAULT_MODULES,
          devices: DEFAULT_DEVICES,
          realLastMsgMs: null,
          alerts: [],
          checklist: {},
          baseline: { aquaFactor: 1, powerFactor: 1 },
          settings: DEFAULT_SETTINGS,
          lastSummaryDay: null,
        });
        toast.success("Demonstração redefinida", {
          description: "Limites, alertas e preferências voltaram ao padrão.",
        });
      },
    }),
    {
      name: "nexocasa-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        mode: s.mode,
        settings: s.settings,
        checklist: s.checklist,
        baseline: s.baseline,
        alerts: s.alerts.filter((a) => a.resolved),
        lastSummaryDay: s.lastSummaryDay,
        installed: {
          aqua: s.modules.aqua.installed,
          power: s.modules.power.installed,
          gas: s.modules.gas.installed,
        },
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State> & { installed?: Record<ModuleKey, boolean> };
        const modules = { ...current.modules };
        if (p.installed) {
          modules.aqua = { ...modules.aqua, installed: p.installed.aqua };
          modules.power = { ...modules.power, installed: p.installed.power };
          modules.gas = { ...modules.gas, installed: p.installed.gas };
        }
        return {
          ...current,
          mode: p.mode ?? current.mode,
          settings: {
            ...current.settings,
            ...(p.settings ?? {}),
            real: { ...current.settings.real, ...(p.settings?.real ?? {}) },
          },
          checklist: p.checklist ?? {},
          baseline: p.baseline ?? current.baseline,
          alerts: p.alerts ?? [],
          lastSummaryDay: p.lastSummaryDay ?? null,
          modules,
        };
      },
    },
  ),
);

export { aquaBaselineHour };
