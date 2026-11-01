import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PANIC_DEFAULT, RAPID_DEFAULTS, STAIN_DEFAULTS, playSound, writeCookie, readCookie } from "@/lib/alarm";
import { useAlarmTimer } from "@/hooks/use-alarm-timer";

vi.mock("@/lib/alarm", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/alarm")>(),
  ensureAudio: vi.fn(), askNotify: vi.fn(), notify: vi.fn(), playSound: vi.fn(() => 500),
}));

describe("Requested timer rules", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); });
  it("uses a 20-minute panic interval", () => { expect(PANIC_DEFAULT.minutes).toBe(20); });
  it("provides 5, 10, 15 and 60-minute quick tests", () => { expect(RAPID_DEFAULTS.map(t => t.minutes)).toEqual([5, 10, 15, 60]); });
  it("provides Leishman with Corante at 3 minutes and Tampão at 5", () => {
    expect(STAIN_DEFAULTS.map(s => ({ name: s.name, timers: s.timers.map(t => [t.label, t.minutes]) }))).toEqual([
      { name: "Leishman", timers: [["Corante", 3], ["Tampão", 5]] },
    ]);
  });
  it("plays once and shows the completion alert momentarily", () => {
    const { result, unmount } = renderHook(() => useAlarmTimer({ minutes: 1, sound: "bip", repeat: false, message: "alert" }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60000));
    expect(playSound).toHaveBeenCalledTimes(1);
    expect(result.current.done).toBe(true);
    expect(result.current.flash).toBe(true);
    act(() => vi.advanceTimersByTime(8000));
    expect(playSound).toHaveBeenCalledTimes(1);
    expect(result.current.flash).toBe(false);
    unmount();
  });
  it("keeps playing until dismissed", () => {
    const { result, unmount } = renderHook(() => useAlarmTimer({ minutes: 1, sound: "sirene", repeat: true, message: "alert" }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60000));
    act(() => vi.advanceTimersByTime(2400));
    expect(playSound).toHaveBeenCalledTimes(3);
    expect(result.current.ringing).toBe(true);
    act(() => result.current.dismiss());
    act(() => vi.advanceTimersByTime(5000));
    expect(playSound).toHaveBeenCalledTimes(3);
    expect(result.current.ringing).toBe(false);
    unmount();
  });
  it("restarts the panic countdown after each interval", () => {
    const { result, unmount } = renderHook(() => useAlarmTimer({ ...PANIC_DEFAULT, autoRestart: true, message: "alert" }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(20 * 60000));
    expect(playSound).toHaveBeenCalledTimes(1);
    expect(result.current.running).toBe(true);
    expect(result.current.remaining).toBe(20 * 60000);
    unmount();
  });
  it("stores time, sound and repeat settings in browser cookies", () => {
    const value = { minutes: 15, sound: "sirene", repeat: true };
    writeCookie("alarm_test", value);
    expect(readCookie("alarm_test", null)).toEqual(value);
  });
});