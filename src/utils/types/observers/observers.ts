export type ObserverTargets<Target extends Node = Element> = Target | Iterable<Target>;
export type ObserverCleanup = () => void;
export type VisibilityCallback = (entry: IntersectionObserverEntry) => void;
export type ResizeCallback = (entry: ResizeObserverEntry) => void;
export type MutationCallback = (records: MutationRecord[]) => void;

export interface VisibilityOptions extends IntersectionObserverInit {
  once?: boolean;
  signal?: AbortSignal;
}

export interface ResizeOptions extends ResizeObserverOptions {
  signal?: AbortSignal;
}

export interface MutationOptions extends MutationObserverInit {
  signal?: AbortSignal;
}

export interface ObserverMethods {
  visibility(targets: ObserverTargets, callback: VisibilityCallback, options?: VisibilityOptions): ObserverCleanup;
  resize(targets: ObserverTargets, callback: ResizeCallback, options?: ResizeOptions): ObserverCleanup;
  mutations(targets: ObserverTargets<Node>, callback: MutationCallback, options?: MutationOptions): ObserverCleanup;
}
