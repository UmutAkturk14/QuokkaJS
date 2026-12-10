import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { $ } from '@modules/core';

describe('DOM mutations and native actions', () => {
  beforeEach(() => { document.body.innerHTML = '<div class="target"><i>old</i></div><div class="target"><i>old</i></div>'; });
  test('clones HTML and element children for every target while preserving original nodes', () => {
    const selection = $('.target');
    const child = document.createElement('b'); child.textContent = 'new';
    expect(selection.append(child)).toBe(selection);
    expect(child.parentNode).toBeNull();
    expect(selection.elements.map(el => el.innerHTML)).toEqual(['<i>old</i><b>new</b>', '<i>old</i><b>new</b>']);
    expect(selection[0].lastChild).not.toBe(selection[1].lastChild);
    selection.prepend('<span>first</span>');
    expect(selection.elements.map(el => el.firstElementChild!.textContent)).toEqual(['first', 'first']);
    const nested = selection[0].firstElementChild as HTMLElement;
    $(selection[0]).append(nested).append(selection[0]);
    expect(selection[0].children.length).toBe(3);
  });
  test('inserts siblings around every target and skips detached parents', () => {
    const selection = $('.target');
    expect(selection.before('<b>before</b>').after($('<em>', { text: 'after' }))).toBe(selection);
    expect(Array.from(document.body.children, el => el.tagName)).toEqual(['B', 'DIV', 'EM', 'B', 'DIV', 'EM']);
    const detached = document.createElement('div');
    expect($(detached).before('<b></b>').after('<b></b>')[0]).toBe(detached);
    expect(detached.parentNode).toBeNull();
  });
  test('reads HTML/value, applies styles to all elements, and uses native focus/click/blur', () => {
    document.body.innerHTML = '<input value="initial"><input value="initial">';
    const selection = $('input');
    selection.elements.forEach(el => { (el as HTMLInputElement).value = 'edited'; });
    expect(selection.val()).toBe('initial');
    expect(selection.elements.map(el => (el as HTMLInputElement).value)).toEqual(['edited', 'edited']);
    expect($('.target').html()).toBe('');
    const wrapper = $('<div>');
    wrapper[0].innerHTML = '<strong>changed</strong>';
    expect(wrapper.html()).toBe('<strong>changed</strong>');
    expect(selection.css('color', 'red', true)).toBe(selection);
    selection.css({ 'background-color': 'blue', opacity: '0.5' });
    expect(selection.css('color')).toBe('rgb(255, 0, 0)');
    expect(selection.elements.map(el => [el.style.getPropertyPriority('color'), el.style.opacity])).toEqual([['important', '0.5'], ['important', '0.5']]);
    const clicked = vi.fn(); selection[0].addEventListener('click', clicked);
    expect($(selection[0]).focus()[0]).toBe(document.activeElement);
    expect(selection.click()).toBe(selection); expect(clicked).toHaveBeenCalledTimes(1);
    expect(selection.blur()).toBe(selection); expect(document.activeElement).toBe(document.body);
  });
});

describe('Animation scheduling and final mutations', () => {
  beforeEach(() => {
    vi.useFakeTimers(); vi.setSystemTime(10000);
    document.body.innerHTML = '<div class="target"></div><div class="target"></div>';
  });
  afterEach(() => { vi.useRealTimers(); });
  const styles = (property: string) => $('.target').elements.map(el => el.style.getPropertyValue(property));
  test('applies synchronous zoom and visibility toggles to every target with chaining', () => {
    const selection = $('.target');
    expect(selection.zoomIn(100, 1.5)).toBe(selection);
    expect(styles('transform')).toEqual(['scale(1.5)', 'scale(1.5)']);
    selection.zoomOut(100).invisible(); expect(styles('visibility')).toEqual(['hidden', 'hidden']);
    selection.toggleVisibility(); expect(styles('visibility')).toEqual(['visible', 'visible']);
    selection.toggleVisibility().visible().hide().toggle(); expect(styles('display')).toEqual(['', '']);
    selection.toggle(); expect(styles('display')).toEqual(['none', 'none']);
    selection.show(); expect(vi.getTimerCount()).toBe(0);
  });
  test('runs every pulse and bounce phase and finishes without pending timers', () => {
    const selection = $('.target');
    expect(selection.pulse(500, 1.2)).toBe(selection);
    expect(styles('transform')[0]).toBe('scale(1.2)');
    for (const expected of ['scale(0.95)', 'scale(1.176)', 'scale(1.01)', 'scale(1)']) {
      vi.advanceTimersByTime(100); expect(styles('transform')).toEqual([expected, expected]);
    }
    selection.bounce(600, 40);
    expect(styles('transform')[0]).toBe('translateY(-40px) scaleY(1)');
    for (const expected of ['translateY(0) scaleY(0.9)', 'translateY(-20px) scaleY(1)', 'translateY(0) scaleY(0.95)', 'translateY(-10px) scaleY(1)', 'translateY(0) scaleY(1)']) {
      vi.advanceTimersByTime(100); expect(styles('transform')).toEqual([expected, expected]);
    }
    expect(vi.getTimerCount()).toBe(0);
  });
  test('delays fade-in and slide target changes, then hides only after the requested duration', () => {
    const selection = $('.target');
    Object.defineProperties(selection[0], { scrollHeight: { value: 90 }, offsetHeight: { value: 80 } });
    expect(selection.fadeIn(100, true)).toBe(selection);
    vi.advanceTimersByTime(9); expect(styles('opacity')).toEqual(['0', '0']);
    vi.advanceTimersByTime(1); expect(styles('opacity')).toEqual(['1', '1']);
    expect(styles('visibility')).toEqual(['visible', 'visible']);
    selection.fadeToggle(100); vi.advanceTimersByTime(99); expect(styles('display')).toEqual(['block', 'block']);
    vi.advanceTimersByTime(1); expect(styles('display')).toEqual(['none', 'none']);
    selection.fadeToggle(100); vi.advanceTimersByTime(10); expect(styles('opacity')).toEqual(['1', '1']);
    selection.fadeOut(100, true); expect(vi.getTimerCount()).toBe(0); expect(styles('display')).toEqual(['block', 'block']);
    selection.slideUp(100); expect(styles('height')).toEqual(['80px', '80px']);
    vi.advanceTimersByTime(10); expect(styles('height')).toEqual(['0px', '0px']);
    vi.advanceTimersByTime(90); expect(styles('display')).toEqual(['none', 'none']);
    selection.slideYToggle(100); vi.advanceTimersByTime(10); expect(styles('height')).toEqual(['90px', '90px']);
    selection.slideYToggle(100); vi.advanceTimersByTime(100); expect(styles('display')).toEqual(['none', 'none']);
    expect(vi.getTimerCount()).toBe(0);
  });
  test('restores flip and glow state and clears the glow interval', () => {
    const selection = $('.target');
    expect(selection.flip(100)).toBe(selection);
    vi.advanceTimersByTime(99); expect(styles('transform')[0]).toBe('rotateY(180deg)');
    vi.advanceTimersByTime(1); expect(styles('transform')[0]).toBe('rotateY(0deg)');
    selection.css({ 'box-shadow': '1px 1px 1px red', 'text-shadow': '1px 1px blue' });
    const original = styles('box-shadow');
    expect(selection.pulseGlow(100, 10)).toBe(selection);
    vi.advanceTimersByTime(100); expect(styles('box-shadow')[0]).toContain('20px');
    vi.advanceTimersByTime(50); expect(styles('box-shadow')).toEqual(original);
    vi.advanceTimersByTime(200); expect(styles('box-shadow')).toEqual(original);
    expect(vi.getTimerCount()).toBe(0);
  });
  test('uses computed horizontal visibility and restores hidden slides', () => {
    const selection = $('.target').css({ transform: 'none', opacity: '1' });
    expect(selection.slideXToggle(100)).toBe(selection);
    vi.advanceTimersByTime(99); expect(styles('visibility')).toEqual(['', '']);
    vi.advanceTimersByTime(1); expect(styles('visibility')).toEqual(['hidden', 'hidden']);
    selection.slideXToggle(100); expect(styles('opacity')).toEqual(['1', '1']);
    expect(styles('visibility')).toEqual(['visible', 'visible']);
    expect(styles('transform')).toEqual(['translateX(0%)', 'translateX(0%)']);
    expect(vi.getTimerCount()).toBe(0);
  });
  test('finishes animation frames and removes the shake transform', () => {
    let callback: FrameRequestCallback | undefined;
    vi.spyOn(performance, 'now').mockReturnValue(0);
    vi.stubGlobal('requestAnimationFrame', vi.fn((next: FrameRequestCallback) => { callback = next; return 1; }));
    const selection = $('.target');
    expect(selection.shake(100, 4)).toBe(selection);
    const frame = (time: number) => { const next = callback!; callback = undefined; next(time); };
    frame(20); expect(styles('transform')).toEqual(['translateX(-4px)', 'translateX(-4px)']);
    frame(50); expect(styles('transform')[0]).toBe('translateX(-4px)');
    frame(100); expect(styles('transform')).toEqual(['none', 'none']);
    expect(callback).toBeUndefined(); expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Directional fade scroll behavior', () => {
  test.each(['fade', 'slide'] as const)('updates %s classes by viewport and scroll direction', animation => {
    vi.useFakeTimers(); vi.setSystemTime(10000);
    document.body.innerHTML = '<main><p>visible</p><p>below</p><button>excluded</button></main>';
    const selection = $('main'), paragraphs = selection[0].querySelectorAll('p');
    let top = window.innerHeight + 20;
    vi.spyOn(paragraphs[0], 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 10, 20, 20));
    vi.spyOn(paragraphs[1], 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, top, 20, 20));
    const add = vi.spyOn(window, 'addEventListener');
    const oldStyles = new Set(document.head.querySelectorAll('style'));
    try {
      expect(selection.directionalFade(true, animation, 'p')).toBe(selection);
      expect(paragraphs[0].className).toBe(`${animation}-target ${animation}-visible`);
      expect(paragraphs[1].className).toBe(`${animation}-target`);
      expect(selection[0].querySelector('button')!.className).toBe('');
      top = 20; vi.stubGlobal('scrollY', 100); window.dispatchEvent(new Event('scroll'));
      expect(paragraphs[1].classList.contains(`${animation}-visible`)).toBe(true);
      vi.advanceTimersByTime(51); top = window.innerHeight + 10;
      vi.stubGlobal('scrollY', 50); window.dispatchEvent(new Event('scroll'));
      expect(paragraphs[1].classList.contains(`${animation}-visible`)).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      // This legacy API has no disposer; tests remove their own installed listener/style.
      for (const [type, listener] of add.mock.calls) if (type === 'scroll') window.removeEventListener(type, listener);
      document.head.querySelectorAll('style').forEach(style => { if (!oldStyles.has(style)) style.remove(); });
      vi.useRealTimers();
    }
  });
});
