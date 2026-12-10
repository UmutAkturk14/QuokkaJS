import { $, type Core } from "../../dist/main";
import { eventManager, type DelegatedEventHandler, type EventForName } from "../../dist/events";

export function checkEvents(element: HTMLElement): void {
  const selection = $(element);
  const delegated: DelegatedEventHandler<"click.menu"> = function (event, matched) {
    const button: number = event.button;
    const target: Element = matched;
    const receiver: Element = this;
    void [button, target, receiver];
  };
  const result: Core = selection.on("click.menu", ".item", delegated, { capture: true, passive: true })
    .once("click.menu", ".item", delegated, { signal: new AbortController().signal })
    .off("click.menu", ".item", delegated, true)
    .off(".menu", undefined, { capture: false });
  selection.on("keydown", function (event) {
    const key: string = event.key;
    const receiver: HTMLElement = this;
    void [key, receiver];
  });
  selection.once("focus.panel", ".field", (event, matched) => {
    const related: EventTarget | null = event.relatedTarget;
    void [related, matched];
  }, true);
  selection.on("custom", event => {
    const native: Event = event;
    void native;
    // @ts-expect-error unknown custom events do not imply a detail payload
    event.detail;
  });
  eventManager.on.call(selection, "click", ".item", (event, matched) => {
    const native: Event = event;
    void [native, matched];
  }, { once: true });
  const mouse: EventForName<"click.menu"> = new MouseEvent("click");
  void [result, mouse];
  // @ts-expect-error keyboard-only property is unavailable on click events
  selection.on("click", event => event.key);
  // @ts-expect-error callback must be callable
  selection.on("click", ".item", "handler");
  // @ts-expect-error capture must be boolean
  selection.on("click", () => {}, { capture: "yes" });
  // @ts-expect-error signal must be AbortSignal
  selection.once("click", () => {}, { signal: 42 });
  // @ts-expect-error selectors must be strings
  selection.on("click", 42, () => {});
}
