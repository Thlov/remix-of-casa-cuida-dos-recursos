import { useEffect } from "react";
import { useNexo } from "@/store/nexo";
import { RealDeviceSource, SimulatedSource, type TelemetrySource } from "@/lib/telemetry";

/** Runs the 1 s simulation tick, or wires the real device source in "real" mode. */
export function useEngine() {
  const mode = useNexo((s) => s.mode);
  const real = useNexo((s) => s.settings.real);
  useEffect(() => {
    let source: TelemetrySource;
    let timer: ReturnType<typeof setInterval> | null = null;
    if (mode === "sim") {
      source = new SimulatedSource();
      timer = setInterval(() => useNexo.getState().tick(), 1000);
    } else {
      source = new RealDeviceSource(real);
      source.start((m) => useNexo.getState().applyTelemetry(m));
    }
    return () => {
      if (timer) clearInterval(timer);
      source.stop();
    };
  }, [mode, real]);
}
