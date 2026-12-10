import { beforeEach, describe, expect, test, vi } from "vitest";
import { $ } from "@modules/core";

function click(element: EventTarget): void {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

function fixture() {
  const roots = Array.from(document.querySelectorAll<HTMLElement>(".root"));
  return { roots, selection: $(roots), first: roots[0].querySelector<HTMLElement>(".item")! };
}

beforeEach(() => {
  document.body.innerHTML = '<div class="outer item"><div class="root"><button class="item"><span>Child</span></button></div><div class="root"><button class="item">Other</button></div></div>';
});

describe("Event delegation", () => {
  test("handles inserted children and passes the nearest match with native currentTarget", () => {
    const { roots, selection } = fixture();
    const seen: Element[] = [];
    const handler = vi.fn(function (this: Element, event: MouseEvent, matched: Element) {
      expect(this).toBe(matched);
      expect(event.currentTarget).toBe(roots[0]);
      seen.push(matched);
    });
    expect(selection.on("click.menu", ".item", handler)).toBe(selection);
    roots[0].insertAdjacentHTML("beforeend", '<section class="item"><button class="item"><b>New</b></button></section>');
    const nested = roots[0].querySelector("b")!;
    click(nested);
    expect(seen).toEqual([nested.parentElement]);
    expect(handler).toHaveBeenCalledOnce();
  });

  test("matches text targets without matching the root or ancestors outside it", () => {
    const { roots, selection, first } = fixture();
    const matches = vi.fn();
    const escapes = vi.fn();
    selection.on("click", ".item", matches).on("click", ".outer", escapes);
    roots[0].classList.add("item");
    click(first.querySelector("span")!.firstChild!);
    click(roots[0]);
    expect(matches).toHaveBeenCalledOnce();
    expect(matches.mock.calls[0][1]).toBe(first);
    expect(escapes).not.toHaveBeenCalled();
  });

  test("keeps direct callback receiver, chaining, detail, and namespace removal compatible", () => {
    const { roots, selection } = fixture();
    const callback = vi.fn(function (this: HTMLElement, event: Event) {
      expect(this).toBe(event.currentTarget);
    });
    const custom = vi.fn();
    expect(selection.on("click.direct", callback).on("save.custom", custom)).toBe(selection);
    click(roots[0]);
    selection.trigger("save", { saved: true });
    expect(callback).toHaveBeenCalledOnce();
    expect(custom).toHaveBeenCalledTimes(2);
    expect(custom.mock.calls[0][0].detail).toEqual({ saved: true });
    selection.off(".direct");
    click(roots[0]);
    expect(callback).toHaveBeenCalledOnce();
  });

  test("removes delegated registrations by original callback, exact selector, and namespace", () => {
    const { selection, first } = fixture();
    const handler = vi.fn();
    selection.on("click.a", ".item", handler).on("click.b", ".item", handler)
      .on("click.a", "button", handler).on("click.a", handler);
    selection.off("click.a", ".item", handler);
    click(first);
    expect(handler).toHaveBeenCalledTimes(3);
    selection.off(".a");
    click(first);
    expect(handler).toHaveBeenCalledTimes(4);
    selection.off("click", handler);
    click(first);
    expect(handler).toHaveBeenCalledTimes(4);
  });

  test("filters capture when requested and removes all capture variants when omitted", () => {
    const { selection, first } = fixture();
    const handler = vi.fn();
    selection.on("click", ".item", handler, true).on("click", ".item", handler, false);
    selection.off("click", ".item", handler, { capture: false });
    click(first);
    expect(handler).toHaveBeenCalledOnce();
    selection.off("click", ".item", handler, false);
    click(first);
    expect(handler).toHaveBeenCalledTimes(2);
    selection.off("click", ".item", handler);
    click(first);
    expect(handler).toHaveBeenCalledTimes(2);
  });

  test("deduplicates equivalent registrations and keeps capture variants distinct", () => {
    const { selection, first } = fixture();
    const handler = vi.fn();
    selection.on("click.a", handler).on("click.a", handler).on("click.a", handler, true);
    click(first);
    expect(handler).toHaveBeenCalledTimes(2);
    selection.off(".a");
    selection.on("click.a", handler);
    click(first);
    expect(handler).toHaveBeenCalledTimes(3);
  });

  test("once is consumed by a match independently for each root", () => {
    const { roots, selection, first } = fixture();
    const handler = vi.fn();
    selection.once("click", ".item", handler);
    click(roots[0]);
    click(first);
    click(first);
    click(roots[1].querySelector("button")!);
    click(roots[1].querySelector("button")!);
    expect(handler).toHaveBeenCalledTimes(2);
  });

  test("direct once is independent per root and removes before recursive dispatch", () => {
    const { roots, selection } = fixture();
    const handler = vi.fn((event: Event) => click(event.currentTarget!));
    selection.once("click", handler);
    roots.forEach(click);
    expect(handler).toHaveBeenCalledTimes(2);
  });

  test("once cleanup survives a throwing callback", () => {
    const { selection, first } = fixture();
    const controller = new AbortController();
    const removeAbort = vi.spyOn(controller.signal, "removeEventListener");
    const handler = vi.fn(() => { throw new Error("handler failed"); });
    const reported = vi.fn((event: ErrorEvent) => event.preventDefault());
    window.addEventListener("error", reported);
    try {
      selection.once("click", ".item", handler, { signal: controller.signal });
      click(first);
      click(first);
      expect(handler).toHaveBeenCalledOnce();
      expect(reported).toHaveBeenCalledOnce();
      expect(removeAbort).toHaveBeenCalledOnce();
    } finally {
      window.removeEventListener("error", reported);
      selection.off("click");
    }
  });

  test("options.once and explicit off use original callbacks", () => {
    const { selection, first } = fixture();
    const handler = vi.fn();
    selection.on("click", ".item", handler, { once: true });
    click(first);
    click(first);
    expect(handler).toHaveBeenCalledOnce();
    selection.once("click", ".item", handler);
    selection.off("click", ".item", handler);
    click(first);
    expect(handler).toHaveBeenCalledOnce();
  });

  test("capture handles non-bubbling events while ordinary delegation does not", () => {
    const { selection, first } = fixture();
    const captured = vi.fn();
    const ordinary = vi.fn();
    selection.on("focus", ".item", captured, { capture: true }).on("focus", ".item", ordinary);
    first.dispatchEvent(new FocusEvent("focus", { bubbles: false }));
    expect(captured).toHaveBeenCalledOnce();
    expect(ordinary).not.toHaveBeenCalled();
  });

  test("passive listeners cannot cancel events", () => {
    const { selection, first } = fixture();
    selection.on("click", ".item", event => event.preventDefault(), { passive: true });
    const passive = new MouseEvent("click", { bubbles: true, cancelable: true });
    first.dispatchEvent(passive);
    expect(passive.defaultPrevented).toBe(false);
    selection.off("click").on("click", ".item", event => event.preventDefault(), { passive: false });
    const active = new MouseEvent("click", { bubbles: true, cancelable: true });
    first.dispatchEvent(active);
    expect(active.defaultPrevented).toBe(true);
  });

  test("abort removes listeners from every root and detaches registry cleanup hooks", () => {
    const { roots, selection, first } = fixture();
    const controller = new AbortController();
    const removeAbort = vi.spyOn(controller.signal, "removeEventListener");
    const removeNative = roots.map(root => vi.spyOn(root, "removeEventListener"));
    const handler = vi.fn();
    selection.on("click", ".item", handler, { capture: true, signal: controller.signal });
    controller.abort();
    roots.forEach(root => click(root.querySelector("button")!));
    expect(handler).not.toHaveBeenCalled();
    removeNative.forEach(spy => expect(spy).toHaveBeenCalledWith("click", expect.any(Function), true));
    expect(removeAbort).toHaveBeenCalledTimes(2);
    selection.on("click", ".item", handler, true);
    click(first);
    expect(handler).toHaveBeenCalledOnce();
  });

  test("already-aborted signals never register and off detaches abort hooks", () => {
    const { roots, selection } = fixture();
    const aborted = new AbortController();
    aborted.abort();
    const addNative = vi.spyOn(roots[0], "addEventListener");
    selection.on("click", vi.fn(), { signal: aborted.signal });
    expect(addNative).not.toHaveBeenCalled();
    const controller = new AbortController();
    const removeAbort = vi.spyOn(controller.signal, "removeEventListener");
    selection.on("click.ns", vi.fn(), { signal: controller.signal }).off(".ns");
    expect(removeAbort).toHaveBeenCalledTimes(2);
  });

  test("cleans up if a signal aborts while listener options are evaluated", () => {
    const { roots, selection, first } = fixture();
    const controller = new AbortController();
    const removeNative = vi.spyOn(roots[0], "removeEventListener");
    const handler = vi.fn();
    selection.on("click", ".item", handler, {
      signal: controller.signal,
      get passive() { controller.abort(); return true; },
    });
    click(first);
    expect(handler).not.toHaveBeenCalled();
    expect(removeNative).toHaveBeenCalledOnce();
    selection.on("click", ".item", handler);
    click(first);
    expect(handler).toHaveBeenCalledOnce();
  });

  test("once detaches its abort hook when it fires", () => {
    const { selection, first } = fixture();
    const controller = new AbortController();
    const removeAbort = vi.spyOn(controller.signal, "removeEventListener");
    selection.once("click", ".item", vi.fn(), { signal: controller.signal });
    click(first);
    expect(removeAbort).toHaveBeenCalledOnce();
    selection.off("click");
    expect(removeAbort).toHaveBeenCalledTimes(2);
  });

  test("does not traverse shadow internals and rejects invalid selectors at registration", () => {
    const { roots, selection } = fixture();
    const host = document.createElement("div");
    roots[0].appendChild(host);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = '<button class="item">Shadow child</button>';
    const handler = vi.fn();
    selection.on("click", ".item", handler);
    shadow.querySelector("button")!.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    expect(handler).not.toHaveBeenCalled();
    const addNative = vi.spyOn(roots[0], "addEventListener");
    expect(() => selection.on("click", "[", handler)).toThrow();
    expect(addNative).not.toHaveBeenCalled();
  });
});
