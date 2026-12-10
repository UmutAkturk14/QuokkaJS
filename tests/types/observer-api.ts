import { Observers as RootObservers } from "../../dist/main";
import { Observers, type ObserverCleanup, type ObserverTargets, type VisibilityOptions, type ResizeOptions, type MutationOptions } from "../../dist/observers";

export function checkObservers(element: HTMLElement): void {
  const same: typeof Observers = RootObservers;
  const targets: ObserverTargets = document.querySelectorAll(".target");
  const visibility: VisibilityOptions = { root: document.body, threshold: [0, 0.5, 1], once: true, signal: new AbortController().signal };
  const resize: ResizeOptions = { box: "border-box" };
  const mutations: MutationOptions = { attributeFilter: ["class"], attributeOldValue: true };
  const stop: ObserverCleanup = Observers.visibility(targets, entry => {
    const native: IntersectionObserverEntry = entry;
    const target: Element = entry.target;
    const ratio: number = entry.intersectionRatio;
    void [native, target, ratio];
  }, visibility);
  Observers.resize([element], entry => {
    const native: ResizeObserverEntry = entry;
    const width: number = entry.contentRect.width;
    void [native, width];
  }, resize)();
  Observers.mutations([document, document.createTextNode("text")], records => {
    const native: MutationRecord[] = records;
    const target: Node = records[0].target;
    void [native, target];
  }, mutations)();
  stop(); stop();
  // @ts-expect-error visibility observes elements rather than text nodes
  Observers.visibility(document.createTextNode("text"), () => {});
  // @ts-expect-error selectors are not implicit targets
  Observers.resize(".target", () => {});
  // @ts-expect-error unsupported native resize box
  Observers.resize(element, () => {}, { box: "outer-box" });
  // @ts-expect-error once is only supported for visibility
  Observers.resize(element, () => {}, { once: true });
  // @ts-expect-error signals must be AbortSignal
  Observers.mutations(element, () => {}, { signal: true });
  // @ts-expect-error intersection entries are not resize entries
  Observers.visibility(element, (entry: ResizeObserverEntry) => { void entry; });
  // @ts-expect-error mutation callbacks receive batches
  Observers.mutations(element, (entry: MutationRecord) => { void entry; });
  void same;
}
