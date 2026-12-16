import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { Modal } from '@/components/common/Modal/Modal';

/**
 * `inertBackground` flips every body-level sibling, which is the whole page —
 * the site header included. That containment is the point: a dialog the page
 * behind can still be clicked is not a dialog.
 */
describe('Modal background containment', () => {
  let header: HTMLElement;
  let main: HTMLElement;

  beforeEach(() => {
    header = document.createElement('header');
    header.className = 'layout__header';
    main = document.createElement('main');
    document.body.append(header, main);
  });

  afterEach(() => {
    header.remove();
    main.remove();
  });

  it('takes the whole background out of reach while it is open', () => {
    render(
      <Modal isOpen inertBackground>
        <p>dialog</p>
      </Modal>,
    );

    expect(header.inert).toBe(true);
    expect(main.inert).toBe(true);
  });

  it('gives it back when it closes', async () => {
    const { rerender } = render(
      <Modal isOpen inertBackground>
        <p>dialog</p>
      </Modal>,
    );

    rerender(
      <Modal isOpen={false} inertBackground>
        <p>dialog</p>
      </Modal>,
    );

    expect(header.inert).toBe(false);
    expect(main.inert).toBe(false);
  });
});

/**
 * The overlay is fixed, full-viewport and `pointer-events: auto` at z-index
 * 9999, so one left behind after a close makes the whole page unclickable.
 * `AnimatePresence` is supposed to remove it and does not (framer-motion 12.16
 * on React 19), which is why `Modal` tears the portal down itself.
 */
describe('Modal teardown', () => {
  const renderModal = (isOpen: boolean) =>
    render(
      <Modal isOpen={isOpen}>
        <p>dialog body</p>
      </Modal>,
    );

  it('renders nothing at all before it is opened', () => {
    renderModal(false);

    expect(screen.queryByText('dialog body')).not.toBeInTheDocument();
  });

  it('takes the overlay out of the page once it closes', async () => {
    const { rerender } = renderModal(true);
    expect(screen.getByText('dialog body')).toBeInTheDocument();

    rerender(
      <Modal isOpen={false}>
        <p>dialog body</p>
      </Modal>,
    );

    await waitFor(() => expect(screen.queryByText('dialog body')).not.toBeInTheDocument());
  });

  /* The exit animation still gets its moment — removing the portal in the same
     render as the close would take the fade away. */
  it('keeps it on screen while the exit animation plays', () => {
    const { rerender } = renderModal(true);

    rerender(
      <Modal isOpen={false}>
        <p>dialog body</p>
      </Modal>,
    );

    expect(screen.getByText('dialog body')).toBeInTheDocument();
  });
});

/**
 * body is the page's scroll container (app/globals.scss: html and body are
 * 100dvh tall), so `lockScroll` hides overflow on body. Locking html would not
 * stop the page scrolling, and a gutter on html would show a second strip next
 * to body's own stable gutter.
 */
describe('Modal lockScroll', () => {
  const originalCSS = (window as unknown as { CSS?: unknown }).CSS;
  const setGutterSupport = (supported: boolean) => {
    Object.defineProperty(window, 'CSS', {
      configurable: true,
      writable: true,
      value: { supports: () => supported },
    });
  };
  const renderModal = (isOpen: boolean) =>
    render(
      <Modal isOpen={isOpen} lockScroll>
        <p>dialog</p>
      </Modal>,
    );

  afterEach(() => {
    Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: originalCSS });
    delete (document.body as unknown as Record<string, unknown>).offsetWidth;
    delete (document.body as unknown as Record<string, unknown>).clientWidth;
    document.body.removeAttribute('style');
    document.documentElement.removeAttribute('style');
    // jsdom's CSSStyleDeclaration has no scrollbarGutter, so Modal's write is a
    // plain property here (unset reads undefined, not '').
    delete (document.body.style as unknown as Record<string, unknown>).scrollbarGutter;
  });

  it('hides overflow on body, keeps its gutter, and leaves html alone', () => {
    setGutterSupport(true);
    document.body.style.overflow = 'auto';
    const { rerender } = renderModal(true);

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.scrollbarGutter).toBe('stable');
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.documentElement.style.scrollbarGutter).toBeFalsy();

    rerender(
      <Modal isOpen={false} lockScroll>
        <p>dialog</p>
      </Modal>,
    );

    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.scrollbarGutter).toBeFalsy();
  });

  it("without scrollbar-gutter support, pads body by its own scrollbar's width", () => {
    setGutterSupport(false);
    Object.defineProperty(document.body, 'offsetWidth', { configurable: true, value: 1440 });
    Object.defineProperty(document.body, 'clientWidth', { configurable: true, value: 1425 });
    // A non-empty starting value: jsdom ignores `paddingRight = ''`, so only a
    // real value shows that the lock puts the previous one back.
    document.body.style.paddingRight = '4px';
    const { unmount } = renderModal(true);

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('19px');
    expect(document.body.style.scrollbarGutter).toBeFalsy();

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('4px');
  });
});
