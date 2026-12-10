import type { Core } from "@modules/core";

export type EventForName<Name extends string> =
  Name extends `${infer Base}.${string}` ? EventForName<Base> :
  Name extends keyof HTMLElementEventMap ? HTMLElementEventMap[Name] : Event;

export type DirectEventHandler<Name extends string> = (this: HTMLElement, event: EventForName<Name>) => void;
export type DelegatedEventHandler<Name extends string> = (this: Element, event: EventForName<Name>, matched: Element) => void;
export type EventCallback = (...args: never[]) => void;
export type ListenerOptions = boolean | AddEventListenerOptions;
export type RemovalOptions = boolean | EventListenerOptions;

export type HandlerEntry = {
  event: string;
  namespace?: string;
  callback: EventListener;
};

export interface HandlerRegistration extends Omit<HandlerEntry, "callback"> {
  callback: EventCallback;
  listener: EventListener;
  selector?: string;
  capture: boolean;
  active: boolean;
  signal?: AbortSignal;
  abort?: () => void;
}

export interface EventMethods {
  on<Name extends string>(this: Core, event: Name, callback: DirectEventHandler<Name>, options?: ListenerOptions): Core;
  on<Name extends string>(this: Core, event: Name, selector: string, callback: DelegatedEventHandler<Name>, options?: ListenerOptions): Core;
  once<Name extends string>(this: Core, event: Name, callback: DirectEventHandler<Name>, options?: ListenerOptions): Core;
  once<Name extends string>(this: Core, event: Name, selector: string, callback: DelegatedEventHandler<Name>, options?: ListenerOptions): Core;
  off(this: Core, event: string, callback?: EventCallback, options?: RemovalOptions): Core;
  off(this: Core, event: string, selector: string, callback?: EventCallback, options?: RemovalOptions): Core;
  trigger(this: Core, event: string, detail?: unknown): Core;
}
