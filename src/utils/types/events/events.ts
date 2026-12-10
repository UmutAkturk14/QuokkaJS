import type { Core } from "../../../modules/core";

export type HandlerEntry = {
  event: string;
  namespace?: string;
  callback: EventListener;
};

export interface EventMethods {
  on(this: Core, event: string, callback: EventListener): Core;
  off(this: Core, event: string, callback?: EventListener): Core;
  once(this: Core, event: string, callback: EventListener): Core;
  trigger(this: Core, event: string, detail?: unknown): Core;
}
