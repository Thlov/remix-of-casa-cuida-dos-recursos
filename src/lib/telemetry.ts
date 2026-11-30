/**
 * NexoCasa — contrato de telemetria (ESP32 → Cloud → App)
 *
 * Tópico base:  nexocasa/{casaId}/{modulo}      modulo ∈ "aqua" | "power" | "gas"
 * Payload JSON publicado pelo ESP32 a cada `intervalo` segundos:
 *
 *   aqua:  { "ts": 1732600000, "flowLpm": 2.4, "litersToday": 142.6, "rssi": -61, "fw": "v1.2.0" }
 *   power: { "ts": 1732600000, "watts": 420, "kwhToday": 6.8, "rssi": -58, "fw": "v1.2.0" }
 *   gas:   { "ts": 1732600000, "ppm": 4, "siren": false, "rssi": -66, "fw": "v1.1.3" }
 *
 * `ts` em segundos Unix (UTC). `rssi` em dBm. Campos extras são ignorados.
 * A interpretação (padrão × anomalia) acontece no app/cloud, não no ESP32.
 */
import type { ModuleKey } from "./format";

export type TelemetryMessage =
  | { module: "aqua"; ts: number; flowLpm: number; litersToday: number; rssi: number; fw?: string }
  | { module: "power"; ts: number; watts: number; kwhToday: number; rssi: number; fw?: string }
  | { module: "gas"; ts: number; ppm: number; siren: boolean; rssi: number; fw?: string };

export type RealConfig = {
  protocol: "mqtt" | "ws" | "rest";
  url: string;
  casaId: string;
  intervalSec: number;
};

export interface TelemetrySource {
  readonly kind: "simulated" | "real";
  start(onMessage: (m: TelemetryMessage) => void): void;
  stop(): void;
}

export const EXAMPLE_PAYLOAD = `// nexocasa/minha-casa/aqua
{
  "ts": 1732600000,
  "flowLpm": 2.4,
  "litersToday": 142.6,
  "rssi": -61,
  "fw": "v1.2.0"
}`;

export const topicFor = (casaId: string, m: ModuleKey) => `nexocasa/${casaId}/${m}`;

/** Simulated source: the store's tick engine produces values itself, so this is a no-op adapter. */
export class SimulatedSource implements TelemetrySource {
  readonly kind = "simulated" as const;
  start() {}
  stop() {}
}

function parse(module: ModuleKey, raw: unknown): TelemetryMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const ts = typeof o["ts"] === "number" ? o["ts"] : Date.now() / 1000;
  const rssi = typeof o["rssi"] === "number" ? o["rssi"] : -70;
  if (module === "aqua" && typeof o["flowLpm"] === "number")
    return { module, ts, rssi, flowLpm: o["flowLpm"], litersToday: Number(o["litersToday"] ?? 0) };
  if (module === "power" && typeof o["watts"] === "number")
    return { module, ts, rssi, watts: o["watts"], kwhToday: Number(o["kwhToday"] ?? 0) };
  if (module === "gas" && typeof o["ppm"] === "number")
    return { module, ts, rssi, ppm: o["ppm"], siren: Boolean(o["siren"]) };
  return null;
}

/**
 * Real device source (skeleton).
 * - ws:   connects to `url`, expects messages `{ "topic": "nexocasa/casa/aqua", "payload": {...} }`.
 * - rest: polls `${url}/${casaId}/{modulo}` every intervalSec, expecting the payload JSON.
 * - mqtt: MQTT over WebSocket. Plug an MQTT client (ex.: mqtt.js) here and subscribe to `nexocasa/{casaId}/#`.
 */
export class RealDeviceSource implements TelemetrySource {
  readonly kind = "real" as const;
  private ws: WebSocket | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(private cfg: RealConfig) {}

  start(onMessage: (m: TelemetryMessage) => void) {
    const { protocol, url, casaId, intervalSec } = this.cfg;
    if (protocol === "rest") {
      const poll = async () => {
        for (const m of ["aqua", "power", "gas"] as ModuleKey[]) {
          try {
            const r = await fetch(`${url.replace(/\/$/, "")}/${casaId}/${m}`);
            if (!r.ok) continue;
            const msg = parse(m, await r.json());
            if (msg) onMessage(msg);
          } catch {
            /* endpoint unreachable: keep waiting */
          }
        }
      };
      void poll();
      this.timer = setInterval(() => void poll(), Math.max(2, intervalSec) * 1000);
      return;
    }
    // ws and mqtt (MQTT-over-WS needs a client library; plain WS bridge works out of the box)
    try {
      this.ws = new WebSocket(url, protocol === "mqtt" ? ["mqtt"] : undefined);
      this.ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as { topic?: string; payload?: unknown };
          const mod = data.topic?.split("/")[2] as ModuleKey | undefined;
          if (!mod) return;
          const msg = parse(mod, data.payload);
          if (msg) onMessage(msg);
        } catch {
          /* ignore malformed */
        }
      };
    } catch {
      this.ws = null;
    }
  }

  stop() {
    this.ws?.close();
    this.ws = null;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

/** Tries to reach the configured endpoint. Resolves with latency in ms or throws. */
export async function testConnection(cfg: RealConfig): Promise<number> {
  const t0 = performance.now();
  if (cfg.protocol === "rest") {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 5000);
    try {
      await fetch(cfg.url, { signal: ctrl.signal, mode: "no-cors" });
    } finally {
      clearTimeout(to);
    }
    return Math.round(performance.now() - t0);
  }
  return new Promise((resolve, reject) => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(cfg.url, cfg.protocol === "mqtt" ? ["mqtt"] : undefined);
    } catch (e) {
      reject(e);
      return;
    }
    const to = setTimeout(() => {
      ws.close();
      reject(new Error("timeout"));
    }, 5000);
    ws.onopen = () => {
      clearTimeout(to);
      ws.close();
      resolve(Math.round(performance.now() - t0));
    };
    ws.onerror = () => {
      clearTimeout(to);
      reject(new Error("erro"));
    };
  });
}
