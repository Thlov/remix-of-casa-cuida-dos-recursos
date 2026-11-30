import { describe, expect, it } from "vitest";
import { PAST_ALERTS, buildSeries, savingsSummary } from "@/lib/history";

const options = { aquaFactor: 1, powerFactor: 1 };

describe("buildSeries", () => {
  it("only fills the daily series up to the current hour", () => {
    const series = buildSeries("aqua", "daily", {
      ...options,
      today: new Date(2026, 10, 27, 15, 30),
    });

    expect(series).toHaveLength(24);
    expect(series[15]?.real).not.toBeNull();
    expect(series[16]?.real).toBeNull();
    expect(series[23]?.real).toBeNull();
  });

  it("starts the daily series empty at midnight", () => {
    const series = buildSeries("power", "daily", {
      ...options,
      today: new Date(2026, 10, 27, 0, 10),
    });

    expect(series[0]?.real).not.toBeNull();
    expect(series.slice(1).every((point) => point.real === null)).toBe(true);
  });

  it("ends weekly and monthly series on the current date", () => {
    const today = new Date(2026, 10, 27, 12);
    const weekly = buildSeries("aqua", "weekly", { ...options, today });
    const monthly = buildSeries("gas", "monthly", { ...options, today });

    expect(weekly).toHaveLength(7);
    expect(monthly).toHaveLength(30);
    expect(weekly.at(-1)?.label).toBe("sex");
    expect(monthly.at(-1)?.label).toBe("27/11");
  });
});

describe("savingsSummary", () => {
  it("sums the seeded incidents", () => {
    expect(savingsSummary([], PAST_ALERTS)).toEqual({ liters: 103, kwh: 4.5 });
  });

  it("adds resolved live alerts with structured savings", () => {
    expect(
      savingsSummary(
        [
          { estimatedSavingsValue: 12, estimatedSavingsUnit: "L" },
          { estimatedSavingsValue: 0.8, estimatedSavingsUnit: "kWh" },
          { estimatedSavingsText: "Ambiente ventilado" },
        ],
        [],
      ),
    ).toEqual({ liters: 12, kwh: 0.8 });
  });

  it("handles an empty history", () => {
    expect(savingsSummary([], [])).toEqual({ liters: 0, kwh: 0 });
  });
});
