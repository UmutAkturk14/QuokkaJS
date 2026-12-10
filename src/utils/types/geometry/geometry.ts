import type { Core } from "../../../modules/core";

export interface GeometryMethods {
  // Basic Box Model
  width(): number;
  height(): number;
  innerWidth(): number;
  innerHeight(): number;
  outerWidth(includeMargin?: boolean): number;
  outerHeight(includeMargin?: boolean): number;

  // Element Position
  offset(): ElementCoordinates;
  position(): ElementCoordinates;
  offsetTop(): number;
  offsetLeft(): number;

  // Scroll
  scrollTop(this: Core, value?: number): Core | number;
  scrollLeft(this: Core, value?: number): Core | number;
  scrollWidth(): number;
  scrollHeight(): number;

  // Visibility / Viewport
  isInViewport(): boolean;

  // Native Rect
  rect(): DOMRect;
}

export interface ElementCoordinates {
  top: number;
  left: number;
}
