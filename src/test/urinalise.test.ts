import { describe, expect, it } from "vitest";
import { bump, cellsPerMl, display, resetCounters, URINE_DEFAULTS, type Counter } from "@/lib/urinalise";

describe("urinálise", () => {
  it("defaults map keys 1-4", () => {
    expect(URINE_DEFAULTS.map((c) => `${c.key}:${c.name}`)).toEqual(["1:Leucócitos", "2:Hemácias", "3:Células epiteliais", "4:Bactérias"]);
  });
  it("numbers add 1 each press", () => {
    const c = URINE_DEFAULTS[0];
    if (!c) throw new Error("Missing default counter");
    expect(bump(bump(c)).value).toBe(2);
  });
  it("crosses stop at +++ with labels", () => {
    let c = URINE_DEFAULTS[2];
    if (!c) throw new Error("Missing default counter");
    expect(display(c = bump(c))).toBe("+ (Raras)");
    expect(display(c = bump(c))).toBe("++ (Moderadas)");
    expect(display(c = bump(c))).toBe("+++ (Numerosas)");
    expect(display(bump(c))).toBe("+++ (Numerosas)");
  });
  it("lists step through items", () => {
    const c: Counter = { id: "x", name: "Cor", key: "5", kind: "lista", value: 0, items: ["Amarelo", "Âmbar"] };
    expect(display(bump(c))).toBe("Âmbar");
    expect(display(bump(bump(c)))).toBe("Amarelo");
  });
  it("cells/mL with defaults 10 mL → 1 mL", () => {
    expect(cellsPerMl(5, 10, 1)).toBeCloseTo(5000);
    expect(cellsPerMl(5, 0, 1)).toBeNull();
  });
  it("resets every counter without changing names, keys or types", () => {
    const counters = URINE_DEFAULTS.map((c) => ({ ...c, value: 3 }));
    expect(resetCounters(counters)).toEqual(URINE_DEFAULTS);
    expect(counters.every((c) => c.value === 3)).toBe(true);
  });
});
