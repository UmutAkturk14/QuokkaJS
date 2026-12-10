import { beforeEach, describe, expect, test, vi } from 'vitest';
import { $ } from '@modules/core';

describe('Geometry arithmetic with controlled layout inputs', () => {
  let element: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = '<div id="parent"><div id="target"></div></div>';
    element = document.getElementById('target')!;
  });
  test('distinguishes client, border, and margin boxes using the first selected element', () => {
    Object.defineProperties(element, {
      clientWidth: { value: 120 }, clientHeight: { value: 70 },
      offsetWidth: { value: 126 }, offsetHeight: { value: 76 },
    });
    element.style.margin = '2px 3px 4px 5px';
    const selection = $('#target, #missing');
    expect(selection.length).toBe(1);
    expect([selection.width(), selection.innerWidth(), selection.height(), selection.innerHeight()]).toEqual([120, 120, 70, 70]);
    expect([selection.outerWidth(), selection.outerHeight(), selection.outerWidth(true), selection.outerHeight(true)]).toEqual([126, 76, 134, 82]);
  });
  test('calculates document offsets and parent-relative positions without changing the native rect', () => {
    const rect = new DOMRect(30, 40, 100, 50);
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(rect);
    vi.spyOn(element.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 15, 200, 200));
    Object.defineProperty(element, 'offsetParent', { configurable: true, value: element.parentElement });
    vi.stubGlobal('pageXOffset', 7); vi.stubGlobal('pageYOffset', 11);
    const selection = $(element);
    expect(selection.offset()).toEqual({ left: 37, top: 51 });
    expect([selection.offsetLeft(), selection.offsetTop()]).toEqual([37, 51]);
    expect(selection.position()).toEqual({ left: 20, top: 25 });
    expect(selection.rect()).toBe(rect);
    Object.defineProperty(element, 'offsetParent', { value: null });
    expect(selection.position()).toEqual({ left: 30, top: 40 });
    vi.stubGlobal('pageXOffset', 0); vi.stubGlobal('pageYOffset', 0);
    document.documentElement.scrollTop = 13;
    document.documentElement.scrollLeft = 17;
    try { expect(selection.offset()).toEqual({ left: 47, top: 53 }); }
    finally { document.documentElement.scrollTop = 0; document.documentElement.scrollLeft = 0; }
  });
  test('sets scroll coordinates including zero, returns the selection, and reads content dimensions', () => {
    Object.defineProperties(element, { scrollWidth: { value: 500 }, scrollHeight: { value: 700 } });
    const selection = $(element);
    expect(selection.scrollTop(42)).toBe(selection);
    expect(selection.scrollLeft(21)).toBe(selection);
    expect([selection.scrollTop(), selection.scrollLeft(), selection.scrollWidth(), selection.scrollHeight()]).toEqual([42, 21, 500, 700]);
    selection.scrollTop(0).scrollLeft(0);
    expect([element.scrollTop, element.scrollLeft]).toEqual([0, 0]);
  });
  test.each([
    [0, 0, 100, 80, true], [-1, 0, 100, 80, false], [0, -1, 100, 80, false],
    [1, 0, 100, 80, false], [0, 1, 100, 80, false],
  ])('checks all viewport edges (%s,%s,%s,%s)', (x, y, width, height, visible) => {
    vi.stubGlobal('innerWidth', 100); vi.stubGlobal('innerHeight', 80);
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, width, height));
    expect($(element).isInViewport()).toBe(visible);
  });
});
