import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Observers } from "@modules/observers";
import { Observers as RootObservers } from "@quokka";

function harness<Entry>() {
  const instances: {
    options: unknown;
    observe: ReturnType<typeof vi.fn>;
    unobserve: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    emit(entries: Entry[]): void;
  }[] = [];
  const Constructor = vi.fn(function NativeObserverMock(callback: (entries: Entry[]) => void, options?: unknown) {
    const instance = { options, observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn(), emit: callback };
    instances.push(instance);
    return instance;
  });
  return { Constructor, instances };
}

let visibility: ReturnType<typeof harness<IntersectionObserverEntry>>;
let resize: ReturnType<typeof harness<ResizeObserverEntry>>;
let mutations: ReturnType<typeof harness<MutationRecord>>;
let first: HTMLElement;
let second: HTMLElement;
const intersection = (target: Element, isIntersecting = true) => ({ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }) as IntersectionObserverEntry;
const resized = (target: Element) => ({ target, contentRect: new DOMRect(0, 0, 20, 10) }) as ResizeObserverEntry;
const mutated = (target: Node) => ({ target, type: "childList" }) as MutationRecord;

beforeEach(() => {
  document.body.innerHTML = '<div id="first"></div><div id="second"></div>';
  first = document.getElementById("first")!;
  second = document.getElementById("second")!;
  visibility = harness<IntersectionObserverEntry>();
  resize = harness<ResizeObserverEntry>();
  mutations = harness<MutationRecord>();
  vi.stubGlobal("IntersectionObserver", visibility.Constructor);
  vi.stubGlobal("ResizeObserver", resize.Constructor);
  vi.stubGlobal("MutationObserver", mutations.Constructor);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Visibility observers", () => {
  test("root/subpath APIs agree and native options reach a shared observer", () => {
    expect(RootObservers).toBe(Observers);
    const callback = vi.fn();
    const controller = new AbortController();
    const cleanup = Observers.visibility([first, second, first], callback, {
      root: document.body, rootMargin: "20px", threshold: [0, 0.5, 1], signal: controller.signal,
    });
    expect(visibility.Constructor).toHaveBeenCalledOnce();
    const native = visibility.instances[0];
    expect(native.options).toEqual({ root: document.body, rootMargin: "20px", threshold: [0, 0.5, 1] });
    expect(native.observe.mock.calls).toEqual([[first], [second]]);
    const entries = [intersection(first, false), intersection(second)];
    native.emit(entries);
    expect(callback.mock.calls).toEqual([[entries[0]], [entries[1]]]);
    cleanup();
  });

  test("once ends each intersecting target and disconnects only after the last", () => {
    const callback = vi.fn();
    const cleanup = Observers.visibility([first, second], callback, { once: true });
    const native = visibility.instances[0];
    native.emit([intersection(first, false)]);
    expect(native.unobserve).not.toHaveBeenCalled();
    native.emit([intersection(first)]);
    expect(native.unobserve).toHaveBeenCalledWith(first);
    expect(native.disconnect).not.toHaveBeenCalled();
    native.emit([intersection(first), intersection(second)]);
    expect(callback).toHaveBeenCalledTimes(3);
    expect(native.unobserve.mock.calls).toEqual([[first], [second]]);
    expect(native.disconnect).toHaveBeenCalledOnce();
    native.emit([intersection(second)]);
    cleanup();
    expect(callback).toHaveBeenCalledTimes(3);
    expect(native.disconnect).toHaveBeenCalledOnce();
  });

  test("completes once before a final callback throws or reenters", () => {
    const controller = new AbortController();
    const detach = vi.spyOn(controller.signal, "removeEventListener");
    const callback = vi.fn(() => {
      visibility.instances[0].emit([intersection(first)]);
      throw new Error("consumer failed");
    });
    const cleanup = Observers.visibility(first, callback, { once: true, signal: controller.signal });
    const native = visibility.instances[0];
    expect(() => native.emit([intersection(first)])).toThrow("consumer failed");
    expect(callback).toHaveBeenCalledOnce();
    expect(native.disconnect).toHaveBeenCalledOnce();
    expect(detach).toHaveBeenCalledOnce();
    cleanup();
    controller.abort();
    expect(native.disconnect).toHaveBeenCalledOnce();
  });

  test("cleanup inside a callback suppresses the rest of the batch and queued deliveries", () => {
    const callback = vi.fn(() => cleanup());
    const cleanup = Observers.visibility([first, second], callback);
    const native = visibility.instances[0];
    native.emit([intersection(first), intersection(second)]);
    native.emit([intersection(first)]);
    expect(callback).toHaveBeenCalledOnce();
    expect(native.disconnect).toHaveBeenCalledOnce();
  });

  test("ignores unknown targets and does not treat an iterable select element as a collection", () => {
    const select = document.createElement("select");
    select.innerHTML = '<option>One</option><option>Two</option>';
    const callback = vi.fn();
    const cleanup = Observers.visibility(select, callback);
    const native = visibility.instances[0];
    expect(native.observe.mock.calls).toEqual([[select]]);
    native.emit([intersection(first)]);
    expect(callback).not.toHaveBeenCalled();
    cleanup();
  });
});

describe("Resize observers", () => {
  test("preserves entry references and box options for every unique target", () => {
    const callback = vi.fn();
    const cleanup = Observers.resize(new Set([first, second]), callback, { box: "border-box" });
    const native = resize.instances[0];
    expect(native.options).toBeUndefined();
    expect(native.observe.mock.calls).toEqual([[first, { box: "border-box" }], [second, { box: "border-box" }]]);
    const entry = resized(first);
    native.emit([entry, resized(second), resized(document.body)]);
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback.mock.calls[0][0]).toBe(entry);
    cleanup();
    cleanup();
    native.emit([resized(first)]);
    expect(callback).toHaveBeenCalledTimes(2);
    expect(native.disconnect).toHaveBeenCalledOnce();
  });

  test("uses native default box and stops mid-batch on abort", () => {
    const controller = new AbortController();
    const detach = vi.spyOn(controller.signal, "removeEventListener");
    const callback = vi.fn(() => controller.abort());
    const cleanup = Observers.resize([first, second], callback, { signal: controller.signal });
    const native = resize.instances[0];
    expect(native.observe).toHaveBeenCalledWith(first, {});
    native.emit([resized(first), resized(second)]);
    native.emit([resized(first)]);
    expect(callback).toHaveBeenCalledOnce();
    expect(native.disconnect).toHaveBeenCalledOnce();
    expect(detach).toHaveBeenCalledOnce();
    cleanup();
  });
});

describe("Mutation observers", () => {
  test("uses native batches and preserves native option implications", () => {
    const callback = vi.fn();
    const controller = new AbortController();
    const cleanup = Observers.mutations([first, second, first], callback, {
      attributeFilter: ["class"], attributeOldValue: true, subtree: true, signal: controller.signal,
    });
    const native = mutations.instances[0];
    const options = { attributeFilter: ["class"], attributeOldValue: true, subtree: true };
    expect(native.observe.mock.calls).toEqual([[first, options], [second, options]]);
    const records = [mutated(first), mutated(second)];
    native.emit(records);
    expect(callback).toHaveBeenCalledOnce();
    expect(callback.mock.calls[0][0]).toBe(records);
    cleanup();
    native.emit(records);
    expect(callback).toHaveBeenCalledOnce();
  });

  test("defaults to subtree child-list observation, including signal-only options", () => {
    const stop = Observers.mutations(first, vi.fn());
    expect(mutations.instances[0].observe).toHaveBeenCalledWith(first, { childList: true, subtree: true });
    stop();
    const stopSecond = Observers.mutations(second, vi.fn(), { signal: new AbortController().signal });
    expect(mutations.instances[1].observe).toHaveBeenCalledWith(second, { childList: true, subtree: true });
    stopSecond();
  });

  test("accepts Document and text-node targets without element-only assumptions", () => {
    const text = document.createTextNode("before");
    const cleanup = Observers.mutations([document, text], vi.fn(), { characterData: true });
    expect(mutations.instances[0].observe.mock.calls).toEqual([[document, { characterData: true }], [text, { characterData: true }]]);
    cleanup();
  });

  test("discards queued records after abort and detaches the signal hook", () => {
    const callback = vi.fn();
    const controller = new AbortController();
    const detach = vi.spyOn(controller.signal, "removeEventListener");
    const cleanup = Observers.mutations(first, callback, { childList: true, signal: controller.signal });
    controller.abort();
    cleanup();
    const native = mutations.instances[0];
    native.emit([mutated(first)]);
    expect(callback).not.toHaveBeenCalled();
    expect(native.disconnect).toHaveBeenCalledOnce();
    expect(detach).toHaveBeenCalledOnce();
  });
});

const kinds = ["visibility", "resize", "mutations"] as const;
const apiNames = { visibility: "IntersectionObserver", resize: "ResizeObserver", mutations: "MutationObserver" };
for (const kind of kinds) {
  describe(`${kind} lifecycle`, () => {
    test("already-aborted and empty subscriptions do not require native APIs", () => {
      vi.stubGlobal(apiNames[kind], undefined);
      const controller = new AbortController();
      controller.abort();
      const stopAborted = Observers[kind](first, vi.fn(), { signal: controller.signal });
      const stopEmpty = Observers[kind]([], vi.fn());
      expect(() => { stopAborted(); stopAborted(); stopEmpty(); }).not.toThrow();
    });

    test("unavailable APIs fail explicitly for active targets without installing abort hooks", () => {
      vi.stubGlobal(apiNames[kind], undefined);
      const controller = new AbortController();
      const attach = vi.spyOn(controller.signal, "addEventListener");
      expect(() => Observers[kind](first, vi.fn(), { signal: controller.signal })).toThrow(`${apiNames[kind]} is not available.`);
      expect(attach).not.toHaveBeenCalled();
    });

    test("cleans up partial registration when observing a later target fails", () => {
      const controller = new AbortController();
      const detach = vi.spyOn(controller.signal, "removeEventListener");
      const nativeHarness = kind === "visibility" ? visibility : kind === "resize" ? resize : mutations;
      const original = nativeHarness.Constructor.getMockImplementation()!;
      nativeHarness.Constructor.mockImplementationOnce((...args: unknown[]) => {
        const native = Reflect.apply(original, undefined, args);
        native.observe.mockImplementation((target: Element) => {
          if (target === second) throw new Error("observe failed");
        });
        return native;
      });
      expect(() => Observers[kind]([first, second], vi.fn(), { signal: controller.signal })).toThrow("observe failed");
      const native = nativeHarness.instances[0];
      expect(native.disconnect).toHaveBeenCalledOnce();
      expect(detach).toHaveBeenCalledOnce();
      controller.abort();
      expect(native.disconnect).toHaveBeenCalledOnce();
    });

    test("abort during construction disconnects without observing targets", () => {
      const controller = new AbortController();
      const nativeHarness = kind === "visibility" ? visibility : kind === "resize" ? resize : mutations;
      const original = nativeHarness.Constructor.getMockImplementation()!;
      nativeHarness.Constructor.mockImplementationOnce((...args: unknown[]) => {
        const native = Reflect.apply(original, undefined, args);
        controller.abort();
        return native;
      });
      const cleanup = Observers[kind](first, vi.fn(), { signal: controller.signal });
      const native = nativeHarness.instances[0];
      expect(native.observe).not.toHaveBeenCalled();
      expect(native.disconnect).toHaveBeenCalledOnce();
      cleanup();
    });

    test("abort during registration stops remaining targets", () => {
      const controller = new AbortController();
      const nativeHarness = kind === "visibility" ? visibility : kind === "resize" ? resize : mutations;
      const original = nativeHarness.Constructor.getMockImplementation()!;
      nativeHarness.Constructor.mockImplementationOnce((...args: unknown[]) => {
        const native = Reflect.apply(original, undefined, args);
        native.observe.mockImplementation(() => controller.abort());
        return native;
      });
      const cleanup = Observers[kind]([first, second], vi.fn(), { signal: controller.signal });
      const native = nativeHarness.instances[0];
      expect(native.observe).toHaveBeenCalledOnce();
      expect(native.disconnect).toHaveBeenCalledOnce();
      cleanup();
    });

    test("cleans up if attaching an abort hook throws", () => {
      const controller = new AbortController();
      vi.spyOn(controller.signal, "addEventListener").mockImplementation(() => { throw new Error("hook failed"); });
      const detach = vi.spyOn(controller.signal, "removeEventListener");
      expect(() => Observers[kind](first, vi.fn(), { signal: controller.signal })).toThrow("hook failed");
      const native = (kind === "visibility" ? visibility : kind === "resize" ? resize : mutations).instances[0];
      expect(native.observe).not.toHaveBeenCalled();
      expect(native.disconnect).toHaveBeenCalledOnce();
      expect(detach).toHaveBeenCalledOnce();
    });

    test("manual cleanup is idempotent and removes abort hooks", () => {
      const controller = new AbortController();
      const detach = vi.spyOn(controller.signal, "removeEventListener");
      const cleanup = Observers[kind](first, vi.fn(), { signal: controller.signal });
      cleanup();
      cleanup();
      controller.abort();
      const native = (kind === "visibility" ? visibility : kind === "resize" ? resize : mutations).instances[0];
      expect(native.disconnect).toHaveBeenCalledOnce();
      expect(detach).toHaveBeenCalledOnce();
    });
  });
}
