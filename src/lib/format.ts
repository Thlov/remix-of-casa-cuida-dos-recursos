export type ModuleKey = "aqua" | "power" | "gas";

export const MODULE_META: Record<
  ModuleKey,
  {
    name: string;
    short: string;
    unit: string;
    colorVar: string;
    text: string;
    bg: string;
    border: string;
  }
> = {
  aqua: {
    name: "NexoAqua",
    short: "Água",
    unit: "L",
    colorVar: "var(--aqua)",
    text: "text-aqua",
    bg: "bg-aqua",
    border: "border-aqua",
  },
  power: {
    name: "NexoPower",
    short: "Energia",
    unit: "kWh",
    colorVar: "var(--power)",
    text: "text-power",
    bg: "bg-power",
    border: "border-power",
  },
  gas: {
    name: "NexoGas",
    short: "Gás",
    unit: "ppm",
    colorVar: "var(--gas)",
    text: "text-gas",
    bg: "bg-gas",
    border: "border-gas",
  },
};

export const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** Minute-of-day (may exceed 1440) -> "HH:MM" */
export function fmtClock(min: number): string {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  return `${pad(m / 60)}:${pad(m % 60)}`;
}

export function parseHHMM(s: string): number {
  const [h, m] = s.split(":");
  return Number(h ?? 0) * 60 + Number(m ?? 0);
}

export const fmtNum = (n: number, d = 1) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Short beep via WebAudio; call only from a user gesture. */
export function beep(durationMs = 600) {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(1320, ctx.currentTime + durationMs / 2000);
    osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + durationMs / 1000);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    osc.onended = () => void ctx.close();
  } catch {
    /* audio unavailable */
  }
}
