import type { Core } from "@modules/core";
import type { HandlerRegistration, EventMethods, EventCallback, ListenerOptions, RemovalOptions } from "@type/events";

const handlerMap = new WeakMap<HTMLElement, HandlerRegistration[]>();

function parseEvent(eventWithNamespace: string): { event: string; namespace?: string } {
  const [event, ...namespace] = eventWithNamespace.split(".");
  return { event, namespace: namespace.join(".") || undefined };
}

function captureOf(options?: ListenerOptions | RemovalOptions): boolean {
  return typeof options === "boolean" ? options : options?.capture ?? false;
}

function removeHandler(root: HTMLElement, entry: HandlerRegistration): void {
  if (!entry.active) return;
  entry.active = false;
  root.removeEventListener(entry.event, entry.listener, entry.capture);
  if (entry.abort) entry.signal?.removeEventListener("abort", entry.abort);
  const remaining = handlerMap.get(root)?.filter(handler => handler !== entry) ?? [];
  if (remaining.length) handlerMap.set(root, remaining);
  else handlerMap.delete(root);
}

function matchedDescendant(root: HTMLElement, target: EventTarget | null, selector: string): Element | undefined {
  const node = target as Node | null;
  if (!node || !root.contains(node)) return;
  let element = node.nodeType === 1 ? node as Element : node.parentElement;
  while (element && element !== root) {
    if (element.matches(selector)) return element;
    element = element.parentElement;
  }
}

function register(
  selection: Core,
  eventWithNamespace: string,
  selectorOrCallback: string | EventCallback,
  callbackOrOptions?: EventCallback | ListenerOptions,
  delegatedOptions?: ListenerOptions,
  forceOnce = false,
): Core {
  const selector = typeof selectorOrCallback === "string" ? selectorOrCallback : undefined;
  const callback = typeof selectorOrCallback === "string" ? callbackOrOptions as EventCallback : selectorOrCallback;
  const options = (selector === undefined ? callbackOrOptions : delegatedOptions) as ListenerOptions | undefined;
  const capture = captureOf(options);
  const settings = typeof options === "object" ? options : undefined;
  const once = forceOnce || settings?.once === true;
  const signal = settings?.signal;
  const { event, namespace } = parseEvent(eventWithNamespace);

  selection.elements.forEach(root => {
    if (signal?.aborted) return;
    if (selector !== undefined) root.matches(selector); // Validate before installing the listener.
    const handlers = handlerMap.get(root) ?? [];
    if (handlers.some(entry => entry.event === event && entry.namespace === namespace &&
      entry.selector === selector && entry.callback === callback && entry.capture === capture)) return;

    const entry: HandlerRegistration = {
      event, namespace, selector, callback, capture, signal, active: true,
      listener(nativeEvent) {
        if (!entry.active) return;
        const matched = selector === undefined ? root : matchedDescendant(root, nativeEvent.target, selector);
        if (!matched) return;
        if (once) removeHandler(root, entry); // Remove before callbacks can redispatch or throw.
        Reflect.apply(callback, matched, selector === undefined ? [nativeEvent] : [nativeEvent, matched]);
      },
    };
    root.addEventListener(event, entry.listener, { capture, passive: settings?.passive });
    handlerMap.set(root, [...handlers, entry]);
    if (signal) {
      entry.abort = () => removeHandler(root, entry);
      try {
        signal.addEventListener("abort", entry.abort, { once: true });
        if (signal.aborted) removeHandler(root, entry);
      } catch (error) {
        removeHandler(root, entry);
        throw error;
      }
    }
  });
  return selection;
}

export const eventManager: EventMethods = {
  on(this: Core, event: string, selectorOrCallback: string | EventCallback,
    callbackOrOptions?: EventCallback | ListenerOptions, options?: ListenerOptions): Core {
    return register(this, event, selectorOrCallback, callbackOrOptions, options);
  },

  once(this: Core, event: string, selectorOrCallback: string | EventCallback,
    callbackOrOptions?: EventCallback | ListenerOptions, options?: ListenerOptions): Core {
    return register(this, event, selectorOrCallback, callbackOrOptions, options, true);
  },

  off(this: Core, eventWithNamespace: string, selectorOrCallback?: string | EventCallback,
    callbackOrOptions?: EventCallback | RemovalOptions, delegatedOptions?: RemovalOptions): Core {
    const selector = typeof selectorOrCallback === "string" ? selectorOrCallback : undefined;
    const callback = typeof selectorOrCallback === "string" ? callbackOrOptions as EventCallback | undefined : selectorOrCallback;
    const options = (selector === undefined ? callbackOrOptions : delegatedOptions) as RemovalOptions | undefined;
    const { event, namespace } = parseEvent(eventWithNamespace);
    this.elements.forEach(root => {
      for (const entry of handlerMap.get(root) ?? []) {
        if ((!event || entry.event === event) && (!namespace || entry.namespace === namespace) &&
          (selector === undefined || entry.selector === selector) && (!callback || entry.callback === callback) &&
          (options === undefined || entry.capture === captureOf(options))) {
          removeHandler(root, entry);
        }
      }
    });
    return this;
  },

  trigger(this: Core, eventWithNamespace: string, detail?: unknown): Core {
    const { event } = parseEvent(eventWithNamespace);
    this.elements.forEach(root => root.dispatchEvent(new CustomEvent(event, { detail })));
    return this;
  },
};
