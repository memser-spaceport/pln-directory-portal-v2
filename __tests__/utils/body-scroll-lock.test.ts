import { lockBodyScroll } from '@/utils/body-scroll-lock';

/**
 * body is the page's scroll container, and every scroll lock shares this one
 * counted lock: the first lock saves body's inline styles, the last unlock puts
 * them back, whatever order the locks end in.
 */
describe('lockBodyScroll', () => {
  const originalCSS = (window as unknown as { CSS?: unknown }).CSS;
  const setGutterSupport = (supported: boolean) => {
    Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: { supports: () => supported } });
  };

  afterEach(() => {
    Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: originalCSS });
    delete (document.body as unknown as Record<string, unknown>).offsetWidth;
    delete (document.body as unknown as Record<string, unknown>).clientWidth;
    document.body.removeAttribute('style');
    // jsdom has no scrollbarGutter: the write is a plain property here.
    delete (document.body.style as unknown as Record<string, unknown>).scrollbarGutter;
  });

  it('locks body (not html) and restores the previous inline value', () => {
    setGutterSupport(true);
    document.body.style.overflow = 'auto';
    const unlock = lockBodyScroll();

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.scrollbarGutter).toBe('stable');
    expect(document.documentElement.style.overflow).toBe('');

    unlock();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.scrollbarGutter).toBeFalsy();
  });

  it.each([
    ['first in, first out', [0, 1]],
    ['last in, first out', [1, 0]],
  ])('stays locked until the last of two locks ends (%s)', (_, order) => {
    setGutterSupport(true);
    document.body.style.overflow = 'auto';
    const unlocks = [lockBodyScroll(), lockBodyScroll()];

    unlocks[order[0]]();
    expect(document.body.style.overflow).toBe('hidden');

    unlocks[order[1]]();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('counts each unlock once, so a repeated unlock cannot end another lock', () => {
    setGutterSupport(true);
    const first = lockBodyScroll();
    const second = lockBodyScroll();

    first();
    first();
    expect(document.body.style.overflow).toBe('hidden');

    second();
    expect(document.body.style.overflow).toBe('');
  });

  it("without scrollbar-gutter support, pads body by its scrollbar's width once and restores it after the last unlock", () => {
    setGutterSupport(false);
    Object.defineProperty(document.body, 'offsetWidth', { configurable: true, value: 1440 });
    Object.defineProperty(document.body, 'clientWidth', { configurable: true, value: 1425 });
    // A non-empty starting value: jsdom ignores `paddingRight = ''`.
    document.body.style.paddingRight = '4px';

    const first = lockBodyScroll();
    expect(document.body.style.paddingRight).toBe('19px');
    const second = lockBodyScroll();
    expect(document.body.style.paddingRight).toBe('19px');
    expect(document.body.style.scrollbarGutter).toBeFalsy();

    first();
    expect(document.body.style.paddingRight).toBe('19px');
    second();
    expect(document.body.style.paddingRight).toBe('4px');
    expect(document.body.style.overflow).toBe('');
  });
});
