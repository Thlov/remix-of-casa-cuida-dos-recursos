import type { ModuleKey } from "./format";

/** Deterministic PRNG so charts are stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hourly share profiles: low at night, peaks morning (6-9h) and evening (18-22h).
const AQUA_PROFILE = [
  0.2, 0.1, 0.1, 0.1, 0.2, 0.8, 4, 7, 6, 3.5, 3, 3.5, 5, 4, 3, 2.5, 3, 4.5, 6.5, 7.5, 6, 4, 2.5, 1,
];
const POWER_PROFILE = [
  0.22, 0.2, 0.19, 0.19, 0.2, 0.25, 0.42, 0.55, 0.45, 0.35, 0.33, 0.36, 0.42, 0.4, 0.36, 0.35, 0.38,
  0.48, 0.66, 0.78, 0.74, 0.62, 0.45, 0.3,
];

export const AQUA_DAILY_BASE = 180; // litros/dia
export const POWER_DAILY_BASE = 9.4; // kWh/dia

const aquaSum = AQUA_PROFILE.reduce((a, b) => a + b, 0);
const powerSum = POWER_PROFILE.reduce((a, b) => a + b, 0);

/** Expected liters in a given hour. */
export const aquaBaselineHour = (h: number, factor = 1) =>
  ((AQUA_PROFILE[h] ?? 1) / aquaSum) * AQUA_DAILY_BASE * factor;
/** Expected instantaneous watts in a given hour. */
export const powerBaselineWatts = (h: number, factor = 1) =>
  ((POWER_PROFILE[h] ?? 0.3) / powerSum) * POWER_DAILY_BASE * 1000 * factor;

export type Point = { label: string; real: number | null; baseline: number; alert?: string };
export type Period = "daily" | "weekly" | "monthly";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export type PastAlert = {
  id: string;
  module: ModuleKey;
  daysAgo: number;
  time: string;
  title: string;
  savings: string;
  savedLiters?: number;
  savedKwh?: number;
  responseMin: number;
};

/** Seeded past incidents (already resolved) that feed markers and summary. */
export const PAST_ALERTS: PastAlert[] = [
  {
    id: "p1",
    module: "aqua",
    daysAgo: 3,
    time: "02:41",
    title: "Fluxo contínuo de madrugada",
    savings: "~38 litros evitados",
    savedLiters: 38,
    responseMin: 6,
  },
  {
    id: "p2",
    module: "power",
    daysAgo: 5,
    time: "20:12",
    title: "Consumo +11% acima do padrão",
    savings: "~1,4 kWh evitados",
    savedKwh: 1.4,
    responseMin: 12,
  },
  {
    id: "p3",
    module: "aqua",
    daysAgo: 12,
    time: "14:05",
    title: "Descarga travada no banheiro",
    savings: "~65 litros evitados",
    savedLiters: 65,
    responseMin: 9,
  },
  {
    id: "p4",
    module: "gas",
    daysAgo: 18,
    time: "12:32",
    title: "Gás acima do limite na cozinha",
    savings: "Ambiente ventilado em 3 min",
    responseMin: 3,
  },
  {
    id: "p5",
    module: "power",
    daysAgo: 24,
    time: "23:48",
    title: "Ar-condicionado esquecido ligado",
    savings: "~3,1 kWh evitados",
    savedKwh: 3.1,
    responseMin: 18,
  },
];

function seedFor(module: ModuleKey, period: Period) {
  return (
    (module === "aqua" ? 11 : module === "power" ? 23 : 37) *
    (period === "daily" ? 1 : period === "weekly" ? 7 : 31)
  );
}

export function buildSeries(
  module: ModuleKey,
  period: Period,
  opts: { aquaFactor: number; powerFactor: number; today?: Date },
): Point[] {
  const rnd = mulberry32(seedFor(module, period));
  const today = opts.today ?? new Date();
  if (period === "daily") {
    const curHour = today.getHours();
    return Array.from({ length: 24 }, (_, h) => {
      let baseline: number;
      if (module === "aqua") baseline = aquaBaselineHour(h, opts.aquaFactor);
      else if (module === "power") baseline = powerBaselineWatts(h, opts.powerFactor) / 1000;
      else baseline = 3;
      const noise = module === "gas" ? rnd() * 3 : baseline * (0.8 + rnd() * 0.4);
      const real = h <= curHour ? +(module === "gas" ? noise : noise).toFixed(2) : null;
      return { label: `${String(h).padStart(2, "0")}h`, real, baseline: +baseline.toFixed(2) };
    });
  }
  const days = period === "weekly" ? 7 : 30;
  return Array.from({ length: days }, (_, i) => {
    const daysAgo = days - 1 - i;
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    let baseline: number;
    if (module === "aqua") baseline = AQUA_DAILY_BASE * opts.aquaFactor * (weekend ? 1.15 : 1);
    else if (module === "power")
      baseline = POWER_DAILY_BASE * opts.powerFactor * (weekend ? 1.1 : 1);
    else baseline = 3;
    let real = module === "gas" ? 1 + rnd() * 4 : baseline * (0.85 + rnd() * 0.25);
    const past = PAST_ALERTS.find((a) => a.module === module && a.daysAgo === daysAgo);
    if (past) real = module === "gas" ? 180 : baseline * 1.28;
    const label =
      period === "weekly"
        ? (WEEKDAYS[d.getDay()] ?? "")
        : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    const point: Point = { label, real: +real.toFixed(2), baseline: +baseline.toFixed(2) };
    if (past) point.alert = past.id;
    return point;
  });
}

export type SavingsAlert = {
  estimatedSavingsValue?: number;
  estimatedSavingsUnit?: "L" | "kWh";
};

/** Total prevented waste, combining seeded incidents with resolved live alerts. */
export function savingsSummary(
  resolved: SavingsAlert[],
  past: PastAlert[] = PAST_ALERTS,
): { liters: number; kwh: number } {
  let liters = past.reduce((total, alert) => total + (alert.savedLiters ?? 0), 0);
  let kwh = past.reduce((total, alert) => total + (alert.savedKwh ?? 0), 0);
  for (const alert of resolved) {
    if (alert.estimatedSavingsUnit === "L") liters += alert.estimatedSavingsValue ?? 0;
    if (alert.estimatedSavingsUnit === "kWh") kwh += alert.estimatedSavingsValue ?? 0;
  }
  return { liters: Math.round(liters), kwh: Math.round(kwh * 10) / 10 };
}

export const PERIOD_UNIT: Record<ModuleKey, Record<Period, string>> = {
  aqua: { daily: "L/h", weekly: "L/dia", monthly: "L/dia" },
  power: { daily: "kWh/h", weekly: "kWh/dia", monthly: "kWh/dia" },
  gas: { daily: "ppm", weekly: "ppm máx.", monthly: "ppm máx." },
};
