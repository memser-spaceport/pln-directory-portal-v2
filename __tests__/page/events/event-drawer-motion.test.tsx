import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { DRAWER_QUICK_TIMING, DRAWER_TIMING, Drawer } from '@/components/common/Drawer/Drawer';
import { NO_PLANS, eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { EventDrawerView, type EventDrawerViewProps } from '@/components/page/events/EventDrawer/EventDrawerView';
import { toEventDetail } from '@/services/events/event-drawer.mappers';

/* LAB-3649: the shared Drawer's timing and reduced motion, and the event drawer's own motion (its quicker timing, the
   content's slide after previous / next, the check that pops on "Yes, I'm going"). jsdom paints no frame: the framer
   mock below writes each motion element's props into `data-motion`, and WAAPI's `animate` is a spy. */

jest.mock('react-calendar', () => ({ __esModule: true, default: () => <div /> }));

const mockReduce = jest.fn(() => false);
/** Off: framer-motion as it is (the exit tests). */
const mockMotion = { on: true };

jest.mock('framer-motion', () => {
  const actual = jest.requireActual('framer-motion');
  const R = jest.requireActual('react');
  const MOTION_KEYS = ['initial', 'animate', 'exit', 'transition'];
  const cache: Record<string, unknown> = {};
  const element = (tag: string) => {
    cache[tag] ??= R.forwardRef((props: Record<string, unknown>, ref: unknown) => {
      if (!mockMotion.on) return R.createElement(actual.motion[tag], { ...props, ref });
      const motionProps: Record<string, unknown> = {};
      const rest: Record<string, unknown> = {};
      Object.entries(props).forEach(([key, value]) => {
        (MOTION_KEYS.includes(key) ? motionProps : rest)[key] = value;
      });
      return R.createElement(tag, { ...rest, ref, 'data-motion': JSON.stringify(motionProps) });
    });
    return cache[tag];
  };
  return {
    ...actual,
    useReducedMotion: () => mockReduce(),
    motion: new Proxy({}, { get: (_, tag: string) => element(tag) }),
    AnimatePresence: (props: { children: React.ReactNode }) =>
      mockMotion.on ? props.children : R.createElement(actual.AnimatePresence, props),
  };
});

const motionOf = (el: Element | null) => JSON.parse(el?.getAttribute('data-motion') ?? 'null');
const overlay = () => document.querySelector('.overlay');
const backdrop = () => document.querySelector('.backdrop');
const panel = () => document.querySelector('.container');
const QUINT = [0.23, 1, 0.32, 1];

function eventView(props: Partial<EventDrawerViewProps> = {}) {
  return (
    <EventDrawerView
      status="ready"
      event={toEventDetail(eventResponse())}
      canMarkGoing
      viewerUid="viewer-1"
      plans={NO_PLANS}
      member={{ teams: [], telegramHandle: null, officeHours: null }}
      attendees={{
        rows: [],
        isLoading: false,
        isError: false,
        hasNextPage: false,
        isFetchingNextPage: false,
        fetchNextPage: jest.fn(),
        search: '',
        onSearchChange: jest.fn(),
      }}
      saving={false}
      onClose={jest.fn()}
      onYes={jest.fn(async () => true)}
      onNotGoing={jest.fn(async () => true)}
      onSave={jest.fn(async () => true)}
      {...props}
    />
  );
}

const realMatchMedia = window.matchMedia;
/** Reduced motion for the WAAPI checks (only that query matches, so no breakpoint hook flips). */
const reduceMotionQuery = () => {
  window.matchMedia = jest.fn((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  mockReduce.mockReturnValue(false);
  mockMotion.on = true;
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
});

describe('the shared Drawer (LAB-3649)', () => {
  it('keeps 300ms ease-out both ways for every drawer that asks for nothing', () => {
    render(
      <Drawer isOpen onClose={jest.fn()}>
        body
      </Drawer>,
    );
    const legacy = { duration: 0.3, ease: 'easeOut' };
    expect(DRAWER_TIMING).toEqual({ enter: legacy, exit: legacy });
    // The dim fades; the overlay round it neither fades nor lets clicks through while it leaves (develop's rule).
    expect(motionOf(backdrop())).toEqual({
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: legacy },
      exit: { opacity: 0, transition: legacy },
    });
    expect(motionOf(overlay())).toEqual({});
    expect(motionOf(panel())).toEqual({
      initial: { x: '100%' },
      animate: { x: 0, transition: legacy },
      exit: { x: '100%', transition: legacy },
    });
  });

  it('runs the panel and the overlay on the timing it is given', () => {
    render(
      <Drawer isOpen onClose={jest.fn()} timing={DRAWER_QUICK_TIMING}>
        body
      </Drawer>,
    );
    const enter = { duration: 0.25, ease: QUINT };
    const exit = { duration: 0.2, ease: QUINT };
    expect(motionOf(backdrop())).toMatchObject({ animate: { transition: enter }, exit: { transition: exit } });
    expect(motionOf(panel())).toMatchObject({ animate: { transition: enter }, exit: { transition: exit } });
  });

  it('under reduced motion is there at once and gone at once, panel and overlay', () => {
    mockReduce.mockReturnValue(true);
    render(
      <Drawer isOpen onClose={jest.fn()} timing={DRAWER_QUICK_TIMING}>
        body
      </Drawer>,
    );
    for (const el of [backdrop(), panel()]) {
      expect(motionOf(el).initial).toBe(false);
      expect(motionOf(el).exit.transition).toEqual({ duration: 0 });
    }
  });

  it('keeps the panel out of the fading dim, so it is never see-through while it slides', () => {
    render(
      <Drawer isOpen onClose={jest.fn()}>
        body
      </Drawer>,
    );
    expect(backdrop()?.contains(panel())).toBe(false);
    expect(backdrop()?.parentElement).toBe(overlay());
    expect(panel()?.parentElement).toBe(overlay());
    // The panel sits after the dim (painted over it) and moves by x only.
    expect(backdrop()?.nextElementSibling).toBe(panel());
    for (const step of ['initial', 'animate', 'exit']) expect(motionOf(panel())[step]).not.toHaveProperty('opacity');
    expect(backdrop()).toHaveAttribute('aria-hidden', 'true');
  });

  it('closes on a click on the dim or the overlay, not on the panel, and never with closeOnOverlayClick off', () => {
    const onClose = jest.fn();
    const { rerender } = render(
      <Drawer isOpen onClose={onClose}>
        <p>body</p>
      </Drawer>,
    );
    fireEvent.click(screen.getByText('body'));
    fireEvent.click(panel() as Element);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(backdrop() as Element);
    fireEvent.click(overlay() as Element);
    expect(onClose).toHaveBeenCalledTimes(2);
    rerender(
      <Drawer isOpen onClose={onClose} closeOnOverlayClick={false}>
        <p>body</p>
      </Drawer>,
    );
    fireEvent.click(backdrop() as Element);
    fireEvent.click(overlay() as Element);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('also for the full-screen drawer', () => {
    mockReduce.mockReturnValue(true);
    render(
      <Drawer isOpen onClose={jest.fn()} fullScreen>
        body
      </Drawer>,
    );
    expect(motionOf(panel())).toEqual({
      initial: false,
      animate: { opacity: 1, transition: DRAWER_TIMING.enter },
      exit: { opacity: 0, transition: { duration: 0 } },
    });
  });
});

describe('the event drawer (LAB-3649)', () => {
  it('opens and closes on the quicker timing, panel and overlay alike', () => {
    render(eventView());
    expect(motionOf(backdrop())).toEqual({
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.25, ease: QUINT } },
      exit: { opacity: 0, transition: { duration: 0.2, ease: QUINT } },
    });
    // Only the event drawer lets a click through to the page while it leaves.
    expect(motionOf(overlay())).toEqual({
      exit: { pointerEvents: 'none', transition: { duration: 0.2, ease: QUINT } },
    });
    expect(motionOf(panel())).toMatchObject({
      initial: { x: '100%' },
      exit: { x: '100%', transition: { duration: 0.2, ease: QUINT } },
    });
  });

  describe('previous / next', () => {
    const realAnimate = Element.prototype.animate;
    let animate: jest.Mock;
    beforeEach(() => {
      animate = jest.fn();
      Element.prototype.animate = animate;
    });
    afterEach(() => {
      // jsdom has no `animate`: delete the stub rather than leave an own `undefined`, which framer reads as WAAPI.
      if (realAnimate) Element.prototype.animate = realAnimate;
      else delete (Element.prototype as Partial<Element>).animate;
    });
    /** Each animation as [the element's class, keyframes, options]. */
    const animations = () =>
      animate.mock.calls.map((call, i) => [(animate.mock.contexts[i] as HTMLElement).className, ...call]);

    it('slides the content in 8px from the right after next, and leaves the panel and the toolbar still', () => {
      render(eventView({ animateIn: false, stepIn: 'next' }));
      expect(animations()).toEqual([
        [
          'body',
          [
            { opacity: 0, transform: 'translateX(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 120, easing: 'ease-out' },
        ],
      ]);
      // The panel shows in place: no entrance.
      expect(motionOf(panel()).initial).toBe(false);
    });

    it('from the left after previous', () => {
      render(eventView({ animateIn: false, stepIn: 'previous' }));
      expect(animations()[0][1]).toEqual([
        { opacity: 0, transform: 'translateX(-8px)' },
        { opacity: 1, transform: 'none' },
      ]);
    });

    it('moves nothing on an opened drawer, nor once the step is taken', () => {
      const { rerender } = render(eventView());
      rerender(eventView());
      expect(animate).not.toHaveBeenCalled();
    });

    it('slides the placeholders in once when the event is still loading, and not the event after them', () => {
      const { rerender } = render(eventView({ status: 'loading', event: null, animateIn: false, stepIn: 'next' }));
      expect(animations().map(([className]) => className)).toEqual(['state']);
      rerender(eventView({ animateIn: false, stepIn: 'next' }));
      expect(screen.getByText('LabWeek Lisbon')).toBeInTheDocument();
      expect(animate).toHaveBeenCalledTimes(1);
    });

    it('moves nothing under reduced motion', () => {
      reduceMotionQuery();
      render(eventView({ animateIn: false, stepIn: 'next' }));
      expect(animate).not.toHaveBeenCalled();
    });

    it('tells the host whether the step came from the keyboard', () => {
      const onNavigate = jest.fn();
      render(eventView({ sequence: ['a', 'labweek-lisbon', 'c'], onNavigate }));
      fireEvent.click(screen.getByRole('button', { name: 'Next event' }), { detail: 1 });
      // A button pressed with Enter or Space clicks with `detail` 0.
      fireEvent.click(screen.getByRole('button', { name: 'Previous event' }), { detail: 0 });
      expect(onNavigate.mock.calls).toEqual([
        ['c', 'next', false],
        ['a', 'previous', true],
      ]);
    });
  });

  describe('"Yes, I\'m going"', () => {
    const check = () => screen.getByText("You're going").querySelector('svg');

    it('pops the check in when the member says yes', async () => {
      render(eventView());
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: "Yes, I'm going" }));
      });
      expect(check()).toHaveClass('goingCheckPop');
    });

    it('shows the check still on an event already marked going', () => {
      render(eventView({ event: toEventDetail(eventResponse({ viewerGoing: true, viewer: { roles: [] } as never })) }));
      expect(check()).not.toHaveClass('goingCheckPop');
    });
  });
});

describe('the drawer leaving, with framer as it is (LAB-3649)', () => {
  beforeEach(() => {
    mockMotion.on = false;
  });
  // framer's frame loop took its requestAnimationFrame at import, so it runs on real time only.
  const tick = (ms: number) =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms));
    });

  function Stay({ onExitComplete, passThrough }: { onExitComplete?: () => void; passThrough?: boolean }) {
    const [open, setOpen] = React.useState(true);
    return (
      <Drawer
        isOpen={open}
        onClose={() => setOpen(false)}
        timing={DRAWER_QUICK_TIMING}
        onExitComplete={onExitComplete}
        passThroughOnExit={passThrough}
      >
        <button type="button" onClick={() => setOpen(false)}>
          Shut
        </button>
      </Drawer>
    );
  }

  it('keeps the overlay while it fades out, letting clicks through, then removes it and says so', async () => {
    const onExitComplete = jest.fn();
    render(<Stay onExitComplete={onExitComplete} passThrough />);
    await tick(400);
    expect(overlay()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Shut' }));
    await tick(30);
    expect(overlay()).not.toBeNull();
    expect((overlay() as HTMLElement).style.pointerEvents).toBe('none');
    expect(onExitComplete).not.toHaveBeenCalled();
    await tick(400);
    expect(overlay()).toBeNull();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
  });

  it('other drawers keep catching clicks on the overlay until it has gone', async () => {
    render(<Stay />);
    await tick(400);
    fireEvent.click(screen.getByRole('button', { name: 'Shut' }));
    await tick(30);
    expect(overlay()).not.toBeNull();
    expect((overlay() as HTMLElement).style.pointerEvents).not.toBe('none');
    await tick(400);
    expect(overlay()).toBeNull();
  });

  it('fades the dim, not the panel, while it slides in and out', async () => {
    render(<Stay />);
    await tick(60);
    const fading = Number((backdrop() as HTMLElement).style.opacity);
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(1);
    expect((panel() as HTMLElement).style.opacity).toBe('');
    expect((overlay() as HTMLElement).style.opacity).toBe('');
    await tick(400);
    fireEvent.click(screen.getByRole('button', { name: 'Shut' }));
    await tick(60);
    expect(Number((backdrop() as HTMLElement).style.opacity)).toBeLessThan(1);
    expect((panel() as HTMLElement).style.opacity).toBe('');
    expect((overlay() as HTMLElement).style.opacity).toBe('');
  });

  it('under reduced motion removes it at once', async () => {
    mockReduce.mockReturnValue(true);
    render(<Stay />);
    await tick(50);
    expect(overlay()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Shut' }));
    await tick(30);
    expect(overlay()).toBeNull();
  });
});
