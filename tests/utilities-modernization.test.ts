import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Utilities } from "@modules/utilities";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(10_000));
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

describe("Modernized callback wrappers", () => {
  test("debounce retains the latest arguments and runs only after the quiet period", () => {
    const callback = vi.fn();
    const debounced = Utilities.debounce(callback, 20);
    debounced("first");
    vi.advanceTimersByTime(10);
    debounced("last", 0, false);
    vi.advanceTimersByTime(19);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback.mock.calls).toEqual([["last", 0, false]]);
  });

  test("leading debounce does not add a trailing call and cancellation reopens it", () => {
    const callback = vi.fn();
    const debounced = Utilities.debounce(callback, 20, true);
    debounced("first");
    debounced("ignored");
    expect(callback.mock.calls).toEqual([["first"]]);
    vi.advanceTimersByTime(20);
    expect(callback).toHaveBeenCalledOnce();
    debounced("second");
    debounced.cancel();
    debounced("third");
    expect(callback.mock.calls).toEqual([["first"], ["second"], ["third"]]);
  });

  test("trailing debounce cancellation preserves identity and cancels pending work", () => {
    const callback = vi.fn();
    const debounced = Utilities.debounce(callback, 20);
    const cancel = debounced.cancel;
    debounced("cancelled");
    cancel(); cancel();
    vi.advanceTimersByTime(50);
    expect(callback).not.toHaveBeenCalled();
    expect(debounced.cancel).toBe(cancel);
    debounced("next");
    vi.advanceTimersByTime(20);
    expect(callback.mock.calls).toEqual([["next"]]);
  });

  test("throttle keeps its immediate call and the latest trailing arguments", () => {
    const callback = vi.fn();
    const throttled = Utilities.throttle(callback, 20);
    throttled("first");
    vi.advanceTimersByTime(5);
    throttled("middle");
    vi.advanceTimersByTime(5);
    throttled("last", 0, false);
    expect(callback.mock.calls).toEqual([["first"]]);
    vi.advanceTimersByTime(10);
    expect(callback.mock.calls).toEqual([["first"], ["last", 0, false]]);
    vi.advanceTimersByTime(20);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  test("zero-delay wrappers retain asynchronous trailing delivery", () => {
    const callback = vi.fn();
    const debounced = Utilities.debounce(callback, 0);
    debounced("debounced");
    expect(callback).not.toHaveBeenCalled();
    vi.runOnlyPendingTimers();
    expect(callback.mock.calls).toEqual([["debounced"]]);
    const throttled = Utilities.throttle(callback, 0);
    throttled("leading");
    throttled("trailing");
    expect(callback.mock.calls).toEqual([["debounced"], ["leading"]]);
    vi.runOnlyPendingTimers();
    expect(callback.mock.calls).toEqual([["debounced"], ["leading"], ["trailing"]]);
  });

  test("wrappers do not forward their call receiver to the supplied callback", () => {
    const receivers: unknown[] = [];
    function callback(this: unknown): void { receivers.push(this); }
    const debounced = Utilities.debounce(callback, 10);
    const throttled = Utilities.throttle(callback, 10);
    debounced.call({ outer: true });
    throttled.call({ outer: true });
    vi.advanceTimersByTime(10);
    expect(receivers).toEqual([undefined, undefined]);
  });
});
