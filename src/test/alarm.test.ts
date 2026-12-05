import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groupNames, laughDue, nightLaughDue, laughTimeFor, isNightHour, PANIC_DEFAULT, QUICK_DEFAULTS, playSound, readCookie, STAIN_DEFAULTS, writeCookie } from "@/lib/alarm";
import { dismiss, dismissRinging, ensure, ensurePanicStarted, getState, pause, removePage, spawnQuick, start, stop } from "@/lib/timer-store";

vi.mock("@/lib/alarm", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/alarm")>(),
  ensureAudio: vi.fn(), askNotify: vi.fn(), notify: vi.fn(), playSound: vi.fn(() => 500),
}));

const preset = (label: string, minutes: number) => ({ id: label, label, minutes, sound: "bip", repeat: false });

describe("Requested timer rules", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); removePage("/x"); });
  afterEach(() => { vi.useRealTimers(); });
  it("uses a 20-minute panic interval", () => { expect(PANIC_DEFAULT.minutes).toBe(20); });
  it("starts panic once and does not restart it on navigation", () => {
    ensurePanicStarted(PANIC_DEFAULT);
    expect(getState().timers["panic"]?.endAt).toBe(Date.now() + 20 * 60000);
    stop("panic"); ensurePanicStarted(PANIC_DEFAULT);
    expect(getState().timers["panic"]?.endAt).toBeNull();
    removePage("/");
  });
  it("provides the requested quick presets with repeating grave sound and auto-delete", () => {
    expect(QUICK_DEFAULTS.map(({ label, minutes, sound, repeat, autoDelete }) => [label, minutes, sound, repeat, autoDelete])).toEqual([
      ["Covid", 15, "pulso", true, true], ["VSR", 15, "pulso", true, true], ["Influenza", 15, "pulso", true, true], ["Dengue NS1", 15, "pulso", true, true], ["Streptococcus", 10, "pulso", true, true],
    ]);
  });
  it("allows a background midnight check during the first five minutes only", () => {
    const day = new Date(2026, 10, 7, 15, 0);
    expect(new Date(laughTimeFor(day, 0)).getHours()).toBe(0);
    expect(new Date(laughTimeFor(day, 0.9999)).getHours()).toBe(5);
    expect(laughDue(new Date(2026, 10, 7, 3, 0), laughTimeFor(day, 0.4))).toBe(true);
    expect(laughDue(new Date(2026, 10, 7, 6, 0), laughTimeFor(day, 0.4))).toBe(false);
    expect(groupNames("Covid, Covid, VSR")).toEqual(["2 Covid", "VSR"]);
  });
  it("starts the next stain timer one minute after completion", () => {
    ensure("chain-first", { label: "Corante", page: "/x", minutes: 3, sound: "bip", repeat: false, next: "chain-next" });
    ensure("chain-next", { label: "Tampão", page: "/x", minutes: 5, sound: "bip", repeat: false });
    start("chain-first"); vi.advanceTimersByTime(180000);
    expect(getState().timers["chain-next"]?.endAt).toBeNull();
    vi.advanceTimersByTime(60000);
    expect(getState().timers["chain-next"]?.endAt).toBe(Date.now() + 300000);
  });
  it("provides Leishman with Corante at 3 minutes and Tampão at 5", () => {
    expect(STAIN_DEFAULTS[0]?.timers.map((t) => [t.label, t.minutes])).toEqual([["Corante", 3], ["Tampão", 5]]);
  });
  it("plays once and finishes", () => {
    ensure("a", { label: "A", page: "/x", minutes: 1, sound: "bip", repeat: false });
    start("a"); vi.advanceTimersByTime(61000);
    expect(playSound).toHaveBeenCalledTimes(1);
    expect(getState().timers["a"]?.done).toBe(true);
  });
  it("keeps playing until dismissed", () => {
    ensure("b", { label: "B", page: "/x", minutes: 1, sound: "bip", repeat: true });
    start("b"); vi.advanceTimersByTime(60500 + 2400);
    expect(getState().timers["b"]?.ringing).toBe(true);
    dismiss("b"); const n = vi.mocked(playSound).mock.calls.length;
    vi.advanceTimersByTime(5000);
    expect(playSound).toHaveBeenCalledTimes(n);
  });
  it("pausing keeps the remaining time", () => {
    ensure("c", { label: "C", page: "/x", minutes: 1, sound: "bip", repeat: false });
    start("c"); vi.advanceTimersByTime(20000); pause("c");
    vi.advanceTimersByTime(60000);
    expect(getState().timers["c"]?.pausedLeft).toBe(40000);
  });
  it("merges same-length quick timers clicked within 1 minute", () => {
    const id = spawnQuick(preset("HIV", 15), "/x");
    vi.advanceTimersByTime(30000);
    expect(spawnQuick(preset("Sífilis", 15), "/x")).toBe(id);
    expect(getState().timers[id]?.label).toBe("HIV, Sífilis");
    vi.advanceTimersByTime(40000);
    expect(spawnQuick(preset("HCV", 15), "/x")).not.toBe(id);
  });
  it("night shift runs from 19:00 to 06:00", () => {
    expect(isNightHour(new Date(2026, 0, 1, 19, 0))).toBe(true);
    expect(isNightHour(new Date(2026, 0, 1, 5, 59))).toBe(true);
    expect(isNightHour(new Date(2026, 0, 1, 6, 0))).toBe(false);
  });
  it("does not play the nightly laugh when disabled", () => {
    const now = new Date(2026, 11, 5, 3, 0);
    expect(nightLaughDue(now, now.getTime() - 1000, false)).toBe(false);
    expect(nightLaughDue(now, now.getTime() - 1000, true)).toBe(true);
  });
  it("keeps panic stopped on opening when automatic start is disabled", async () => {
    vi.resetModules();
    const store = await import("@/lib/timer-store");
    store.ensurePanicStarted({ ...PANIC_DEFAULT, autoStart: false });
    expect(store.getState().timers["panic"]?.endAt).toBeNull();
    store.ensurePanicStarted(PANIC_DEFAULT);
    expect(store.getState().timers["panic"]?.endAt).toBeNull();
    store.start("panic");
    expect(store.getState().timers["panic"]?.endAt).toBe(Date.now() + 20 * 60000);
    store.removePage("/");
  });
  it("stores settings in browser cookies", () => {
    writeCookie("alarm_test", { minutes: 15 });
    expect(readCookie("alarm_test", null)).toEqual({ minutes: 15 });
  });
});

describe("Dismiss and auto-delete", () => {
  beforeEach(() => { vi.useFakeTimers(); removePage("/y"); });
  afterEach(() => { vi.useRealTimers(); });
  it("dismiss returns the timer to its full time without starting", () => {
    ensure("d", { label: "D", page: "/y", minutes: 1, sound: "bip", repeat: true, autoRestart: true });
    start("d"); vi.advanceTimersByTime(61000); dismiss("d");
    const e = getState().timers["d"];
    expect([e?.endAt, e?.ringing, e?.done]).toEqual([null, false, false]);
  });
  it("auto-delete removes the timer after dismissing", () => {
    ensure("e", { label: "E", page: "/y", minutes: 1, sound: "bip", repeat: true, autoDelete: true });
    start("e"); vi.advanceTimersByTime(61000); dismiss("e");
    expect(getState().timers["e"]).toBeUndefined();
  });
  it("dismissRinging dismisses only finished timers of that page", () => {
    ensure("r1", { label: "R1", page: "/y", minutes: 1, sound: "bip", repeat: true });
    ensure("r2", { label: "R2", page: "/y", minutes: 2, sound: "bip", repeat: true });
    ensure("r3", { label: "R3", page: "/z", minutes: 1, sound: "bip", repeat: true });
    start("r1"); start("r2"); start("r3");
    vi.advanceTimersByTime(61000);
    expect(dismissRinging("/y")).toBe(1);
    expect([getState().timers["r1"]?.ringing, getState().timers["r2"]?.endAt !== null, getState().timers["r3"]?.ringing]).toEqual([false, true, true]);
    expect(dismissRinging("/y")).toBe(0);
    removePage("/z");
  });
  it("finds sectors by approximate name", async () => {
    const { searchRamais } = await import("@/lib/ramais");
    const list = [{ setor: "Laboratório", ramal: "1", grupo: "" }, { setor: "UTI Adulto", ramal: "2", grupo: "" }];
    expect(searchRamais("labrt", list).map((r) => r.setor)).toEqual(["Laboratório"]);
  });
});
