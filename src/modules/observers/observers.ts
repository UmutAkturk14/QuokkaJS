import type { ObserverTargets, ObserverMethods } from "@type/observers";

const noop = (): void => {};

function uniqueTargets<Target extends Node>(targets: ObserverTargets<Target>): Target[] {
  const list = "nodeType" in targets ? [targets as Target] : Array.from(targets as Iterable<Target>);
  return [...new Set(list)];
}

function subscription(signal?: AbortSignal) {
  let active = true;
  let observer: Pick<MutationObserver, "disconnect"> | undefined;
  const cleanup = (): void => {
    if (!active) return;
    active = false;
    signal?.removeEventListener("abort", cleanup);
    const native = observer;
    observer = undefined;
    native?.disconnect();
  };
  return {
    get active() { return active; },
    cleanup,
    attach(native: Pick<MutationObserver, "disconnect">): void {
      observer = native;
      signal?.addEventListener("abort", cleanup, { once: true });
      if (signal?.aborted) cleanup();
    },
  };
}

export const Observers: ObserverMethods = {
  visibility(targets, callback, options = {}) {
    const { once, signal, ...nativeOptions } = options;
    if (signal?.aborted) return noop;
    const remaining = new Set(uniqueTargets(targets));
    if (signal?.aborted || !remaining.size) return noop;
    if (typeof IntersectionObserver === "undefined") throw new Error("IntersectionObserver is not available.");
    const state = subscription(signal);
    try {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!state.active) break;
          if (!remaining.has(entry.target)) continue;
          if (once && entry.isIntersecting) {
            remaining.delete(entry.target);
            observer.unobserve(entry.target);
            if (!remaining.size) state.cleanup(); // Finish before the final callback can throw or reenter.
          }
          callback(entry);
        }
      }, nativeOptions);
      state.attach(observer);
      for (const target of remaining) {
        if (!state.active) break;
        observer.observe(target);
      }
    } catch (error) {
      state.cleanup();
      throw error;
    }
    return state.cleanup;
  },

  resize(targets, callback, options = {}) {
    const { signal, ...nativeOptions } = options;
    if (signal?.aborted) return noop;
    const elements = new Set(uniqueTargets(targets));
    if (signal?.aborted || !elements.size) return noop;
    if (typeof ResizeObserver === "undefined") throw new Error("ResizeObserver is not available.");
    const state = subscription(signal);
    try {
      const observer = new ResizeObserver(entries => {
        for (const entry of entries) {
          if (!state.active) break;
          if (elements.has(entry.target)) callback(entry);
        }
      });
      state.attach(observer);
      for (const target of elements) {
        if (!state.active) break;
        observer.observe(target, nativeOptions);
      }
    } catch (error) {
      state.cleanup();
      throw error;
    }
    return state.cleanup;
  },

  mutations(targets, callback, options = {}) {
    const { signal, ...suppliedOptions } = options;
    const nativeOptions = Object.keys(suppliedOptions).length ? suppliedOptions : { childList: true, subtree: true };
    if (signal?.aborted) return noop;
    const nodes = uniqueTargets(targets);
    if (signal?.aborted || !nodes.length) return noop;
    if (typeof MutationObserver === "undefined") throw new Error("MutationObserver is not available.");
    const state = subscription(signal);
    try {
      const observer = new MutationObserver(records => {
        if (state.active && records.length) callback(records);
      });
      state.attach(observer);
      for (const target of nodes) {
        if (!state.active) break;
        observer.observe(target, nativeOptions);
      }
    } catch (error) {
      state.cleanup();
      throw error;
    }
    return state.cleanup;
  },
};
