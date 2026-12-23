import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { Modal } from '@/components/common/Modal/Modal';
import { MobileDrawer } from '@/components/ui/MobileDrawer/MobileDrawer';
import { lockBodyScroll } from '@/utils/body-scroll-lock';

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
 * Two dialogs can hold the same background inert. The page is free again only when the last one lets go, whichever
 * closes first (LAB-3729: the launch modal steps aside under another dialog, and must not free the page it left).
 */
describe('Modal background containment, stacked', () => {
  let main: HTMLElement;

  beforeEach(() => {
    main = document.createElement('main');
    document.body.append(main);
  });

  afterEach(() => {
    main.remove();
  });

  const two = (a: boolean, b: boolean) => (
    <>
      <Modal isOpen={a} inertBackground>
        <p>first</p>
      </Modal>
      <Modal isOpen={b} inertBackground>
        <p>second</p>
      </Modal>
    </>
  );

  it('keeps the page inert until the second one closes, when the first closes first', () => {
    const { rerender } = render(two(true, true));
    expect(main.inert).toBe(true);

    rerender(two(false, true));
    expect(main.inert).toBe(true);

    rerender(two(false, false));
    expect(main.inert).toBe(false);
  });

  it('keeps the page inert until the first one closes, when the second closes first', () => {
    const { rerender } = render(two(true, true));

    rerender(two(true, false));
    expect(main.inert).toBe(true);

    rerender(two(false, false));
    expect(main.inert).toBe(false);
  });

  it('one alone gives the page back when it closes, as before', () => {
    const { rerender } = render(two(true, false));
    expect(main.inert).toBe(true);
    rerender(two(false, false));
    expect(main.inert).toBe(false);
  });

  it('leaves alone what was already inert when it opened', () => {
    main.inert = true;
    const { rerender } = render(two(true, false));
    rerender(two(false, false));
    expect(main.inert).toBe(true);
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

/**
 * Stacked locks share one counted body lock, so they may end in any order. Before
 * the count, each Modal wrote back the value it saw on open: the lower modal
 * closing first unlocked the page under the upper one, and the upper one then
 * wrote `hidden` back and left the page unable to scroll.
 */
describe('Modal lockScroll, stacked', () => {
  const originalCSS = (window as unknown as { CSS?: unknown }).CSS;

  beforeEach(() => {
    Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: { supports: () => true } });
    document.body.style.overflow = 'auto';
  });

  afterEach(() => {
    Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: originalCSS });
    document.body.removeAttribute('style');
    delete (document.body.style as unknown as Record<string, unknown>).scrollbarGutter;
  });

  const Pair = ({ a, b }: { a: boolean; b: boolean }) => (
    <>
      <Modal isOpen={a} lockScroll>
        <p>A</p>
      </Modal>
      <Modal isOpen={b} lockScroll>
        <p>B</p>
      </Modal>
    </>
  );

  it('A and B open, A closes, then B: locked until B closes', () => {
    const { rerender } = render(<Pair a b={false} />);
    rerender(<Pair a b />);
    rerender(<Pair a={false} b />);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Pair a={false} b={false} />);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('both close in one commit: the page scrolls again', () => {
    const { rerender } = render(<Pair a b={false} />);
    rerender(<Pair a b />);
    rerender(<Pair a={false} b={false} />);

    expect(document.body.style.overflow).toBe('auto');
  });

  /* The older modal's capture Escape listener runs first, so Escape closes the
     lower modal while the newer one, opened later in another subtree, stays. */
  it('Escape closes the older modal first, then the newer one closes: the page scrolls again', () => {
    function Stack() {
      const [a, setA] = React.useState(true);
      const [b, setB] = React.useState(false);
      return (
        <>
          <section>
            <Modal isOpen={a} onClose={() => setA(false)} lockScroll>
              <button onClick={() => setB(true)}>open B</button>
            </Modal>
          </section>
          <aside>
            <Modal isOpen={b} onClose={() => setB(false)} lockScroll>
              <button onClick={() => setB(false)}>close B</button>
            </Modal>
          </aside>
        </>
      );
    }
    render(<Stack />);
    fireEvent.click(screen.getByRole('button', { name: 'open B' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'close B' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'close B' }));
    expect(document.body.style.overflow).toBe('auto');
  });

  it('a drawer opening and closing over a modal keeps the page locked until the modal closes', () => {
    const Mixed = ({ modal, drawer }: { modal: boolean; drawer: boolean }) => (
      <>
        <Modal isOpen={modal} lockScroll>
          <p>modal</p>
        </Modal>
        <MobileDrawer isOpen={drawer} onClose={() => {}}>
          <p>drawer</p>
        </MobileDrawer>
      </>
    );
    const { rerender } = render(<Mixed modal drawer={false} />);
    rerender(<Mixed modal drawer />);
    rerender(<Mixed modal drawer={false} />);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Mixed modal={false} drawer={false} />);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('a drawer lock taken directly outlives the modal that was open first', () => {
    const { rerender } = render(<Pair a b={false} />);
    const unlockDrawer = lockBodyScroll();
    rerender(<Pair a={false} b={false} />);
    expect(document.body.style.overflow).toBe('hidden');

    unlockDrawer();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('unmounting with both modals open restores the page', () => {
    const { rerender, unmount } = render(<Pair a b={false} />);
    rerender(<Pair a b />);
    unmount();

    expect(document.body.style.overflow).toBe('auto');
  });
});
