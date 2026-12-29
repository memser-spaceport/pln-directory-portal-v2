import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { EventDrawer } from '@/components/page/events/EventDrawer';
import { NO_PLANS, eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { useCurrentUserStore } from '@/services/auth/store';
import type { EventDetailResponse, MyGatheringPlans } from '@/services/events/event-drawer.types';

const flag = { on: true };
jest.mock('@/utils/event-drawer', () => ({
  get SHOW_EVENT_DRAWER() {
    return flag.on;
  },
}));

jest.mock('react-calendar', () => ({ __esModule: true, default: () => <div /> }));

const toastError = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: (...a: unknown[]) => toastError(...a) } }));

const analytics = {
  onEventDrawerOpened: jest.fn(),
  onEventGoingMarked: jest.fn(),
  onEventNotGoingMarked: jest.fn(),
  onEventPlansSaved: jest.fn(),
  onEventAttendeesOpened: jest.fn(),
  onEventDrawerStepped: jest.fn(),
  onEventLinkCopied: jest.fn(),
  onEventEventsAppOpened: jest.fn(),
  onEventHostLinkClicked: jest.fn(),
};
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

const access = { canWrite: true, canRead: true, isLoading: false, isError: false };
jest.mock('@/services/access-control/hooks/useIrlGoingAccess', () => ({ useIrlGoingAccess: () => access }));

const queries: {
  /** Renders of a drawer: each mounted drawer asks for its event. */
  detailCalls: number;
  detail: { data: EventDetailResponse | null | undefined; isError: boolean; refetch: jest.Mock };
  detailOptions?: { anonymous?: boolean };
  plans: { data: MyGatheringPlans | undefined; isError: boolean };
  attendeesEnabled: boolean[];
} = {
  detailCalls: 0,
  detail: { data: undefined, isError: false, refetch: jest.fn() },
  plans: { data: undefined, isError: false },
  attendeesEnabled: [],
};
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({
  useEventDetail: (_uid: string, options?: { anonymous?: boolean }) => {
    queries.detailCalls += 1;
    queries.detailOptions = options;
    return queries.detail;
  },
  useMyGatheringPlans: () => queries.plans,
  useEventAttendees: ({ enabled }: { enabled: boolean }) => {
    queries.attendeesEnabled.push(enabled);
    return {
      data: undefined,
      isLoading: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: jest.fn(),
    };
  },
}));

const markGoing = { mutateAsync: jest.fn(), isPending: false };
const removeGoing = { mutateAsync: jest.fn(), isPending: false };
const updatePlans = { mutateAsync: jest.fn(), isPending: false };
jest.mock('@/services/events/hooks/useEventDrawerMutations', () => ({
  ...jest.requireActual('@/services/events/hooks/useEventDrawerMutations'),
  useMarkGoing: () => markGoing,
  useRemoveGoing: () => removeGoing,
  useUpdateEventPlans: () => updatePlans,
}));

const goToLogin = jest.fn();
jest.mock('@/components/core/login/utils/loginRedirect', () => ({ useLoginRedirect: () => goToLogin }));

/*
 * Its own file: framer-motion's frame clock is module state, and a test elsewhere that fakes the clock (the ended
 * drawer's `useFakeTimers({ now })`) leaves it so that an exit finishes at once.
 */
/*
 * LAB-3649: the event drawer's motion through its host. A close plays the exit before the drawer goes; previous / next
 * by a pointer slides the next event in from its side, by the keyboard shows it at once. What the drawer does with the
 * page's scroll and with focus stays as before: it takes no scroll lock, and it moves no focus on open, step or close.
 */
describe('EventDrawer motion through its host (LAB-3649)', () => {
  const SEQUENCE = ['prev-one', 'labweek-lisbon', 'next-one'];
  // Stub WAAPI on divs only: framer looks for it on Element.prototype, so it keeps its own JS animations.
  const ownAnimate = Object.getOwnPropertyDescriptor(HTMLDivElement.prototype, 'animate');
  let animate: jest.Mock;
  const steps = () =>
    animate.mock.calls
      .filter((_, i) => (animate.mock.contexts[i] as HTMLElement).classList.contains('body'))
      .map(([keyframes]) => keyframes[0].transform);
  const overlay = () => document.querySelector('.overlay') as HTMLElement | null;
  const backdrop = () => document.querySelector('.backdrop') as HTMLElement | null;
  const panel = () => document.querySelector('.container') as HTMLElement | null;
  const wait = (ms: number) =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms));
    });

  function Host({ start = null, initialStep }: { start?: string | null; initialStep?: 'attendees' }) {
    const [uid, setUid] = React.useState<string | null>(start);
    const [, setPokes] = React.useState(0);
    return (
      <>
        <button type="button" onClick={() => setPokes((n) => n + 1)}>
          Poke the page
        </button>
        <button type="button" onClick={() => setUid('labweek-lisbon')}>
          Open the event
        </button>
        <button type="button" onClick={() => setUid('next-one')}>
          Open next-one
        </button>
        <EventDrawer
          eventUid={uid}
          source="all-events"
          onClose={() => setUid(null)}
          sequence={SEQUENCE}
          onNavigate={setUid}
          initialStep={initialStep}
        />
      </>
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    queries.detailCalls = 0;
    flag.on = true;
    queries.detail = { data: eventResponse(), isError: false, refetch: jest.fn() };
    queries.plans = { data: NO_PLANS, isError: false };
    useCurrentUserStore.setState({ currentUser: { uid: 'viewer-1', name: 'Maya', leadingTeams: [] } as never });
    animate = jest.fn();
    Object.defineProperty(HTMLDivElement.prototype, 'animate', { value: animate, configurable: true, writable: true });
    document.body.style.overflow = '';
  });
  afterEach(() => {
    if (ownAnimate) Object.defineProperty(HTMLDivElement.prototype, 'animate', ownAnimate);
    else delete (HTMLDivElement.prototype as Partial<HTMLDivElement>).animate;
  });

  it('a pointer step slides the event in from its side, the panel still; a keyboard step is instant', async () => {
    render(<Host start="labweek-lisbon" />);
    await wait(400);
    expect(steps()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Next event' }), { detail: 1 });
    expect(steps()).toEqual(['translateX(8px)']);
    // The new drawer is in place at once: no slide-in, no fade.
    expect(panel()?.style.transform).toBe('none');
    expect(backdrop()?.style.opacity).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Previous event' }), { detail: 1 });
    expect(steps()).toEqual(['translateX(8px)', 'translateX(-8px)']);
    // Enter or Space on the button (a click with `detail` 0).
    fireEvent.click(screen.getByRole('button', { name: 'Next event' }), { detail: 0 });
    expect(steps()).toHaveLength(2);
    expect(analytics.onEventDrawerStepped).toHaveBeenCalledTimes(3);
  });

  it('a close plays the exit, letting clicks through to the page, then the drawer goes', async () => {
    render(<Host start="labweek-lisbon" />);
    await wait(400);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(30);
    expect(overlay()).not.toBeNull();
    expect(overlay()?.style.pointerEvents).toBe('none');
    await wait(400);
    expect(overlay()).toBeNull();
    expect(screen.queryByTestId('event-drawer-toolbar')).toBeNull();
  });

  it('a drawer opened again after a step slides in afresh, with no step replayed', async () => {
    render(<Host start="labweek-lisbon" />);
    await wait(400);
    fireEvent.click(screen.getByRole('button', { name: 'Next event' }), { detail: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(400);
    expect(overlay()).toBeNull();
    animate.mockClear();
    // The event the step went to, opened again from the page.
    fireEvent.click(screen.getByRole('button', { name: 'Open next-one' }));
    await act(async () => {});
    expect(steps()).toEqual([]);
    expect(backdrop()?.style.opacity).not.toBe('1');
  });

  // LAB-3649 review: the same event opened again while its drawer is still leaving.
  const BACK = { name: 'Back to event' };
  it('an event opened again during the exit gets a new drawer: its open is recorded and its step applies again', async () => {
    render(<Host initialStep="attendees" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the event' }));
    await wait(400);
    expect(analytics.onEventDrawerOpened).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', BACK));
    expect(screen.queryByRole('button', BACK)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(30);
    expect(overlay()?.style.pointerEvents).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: 'Open the event' }));
    await act(async () => {});
    expect(analytics.onEventDrawerOpened).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', BACK)).toBeInTheDocument();
    await wait(400);
    expect(document.querySelectorAll('.overlay')).toHaveLength(1);
    expect(overlay()?.style.pointerEvents).not.toBe('none');
    expect(backdrop()?.style.opacity).toBe('1');
  });

  it('an event opened again after the exit gets a new drawer too', async () => {
    render(<Host initialStep="attendees" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the event' }));
    await wait(400);
    fireEvent.click(screen.getByRole('button', BACK));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(400);
    expect(overlay()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open the event' }));
    await act(async () => {});
    expect(analytics.onEventDrawerOpened).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', BACK)).toBeInTheDocument();
  });

  it('once the exit has played, the closed drawer is gone from the page, not kept mounted', async () => {
    render(<Host start="labweek-lisbon" />);
    await wait(400);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(400);
    expect(overlay()).toBeNull();
    const calls = queries.detailCalls;
    fireEvent.click(screen.getByRole('button', { name: 'Poke the page' }));
    expect(queries.detailCalls).toBe(calls);
  });

  it('takes no scroll lock and moves no focus on open, step and close, as before', async () => {
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'Open the event' });
    opener.focus();
    fireEvent.click(opener);
    await wait(400);
    expect(overlay()).not.toBeNull();
    // Open: focus stays on what opened it, and the page keeps its scroll.
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
    // Step: the pressed button goes with the drawer it was in, so focus falls to the page.
    const next = screen.getByRole('button', { name: 'Next event' });
    next.focus();
    fireEvent.click(next, { detail: 1 });
    expect(document.activeElement).toBe(document.body);
    expect(document.body.style.overflow).toBe('');
    // Close: nothing takes focus, and no lock is left behind.
    opener.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await wait(400);
    expect(overlay()).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('');
  });

  // LAB-3673: Enter or Space on previous / next keeps focus in the drawer, on the same button of the next event.
  describe('a keyboard step keeps focus in the drawer', () => {
    const pressWithKeyboard = (name: string) => {
      const button = screen.getByRole('button', { name });
      button.focus();
      fireEvent.click(button, { detail: 0 });
    };

    it('on the same button of the event stepped to', async () => {
      render(<Host start="labweek-lisbon" />);
      await wait(400);
      pressWithKeyboard('Next event');
      await act(async () => {});
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next event' }));
      pressWithKeyboard('Previous event');
      await act(async () => {});
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Previous event' }));
    });

    it('on Close when that button is off at the end of the list', async () => {
      render(<Host start="labweek-lisbon" />);
      await wait(400);
      queries.detail = { data: eventResponse({ uid: 'next-one' }), isError: false, refetch: jest.fn() };
      pressWithKeyboard('Next event');
      await act(async () => {});
      expect(screen.getByRole('button', { name: 'Next event' })).toBeDisabled();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    });

    const stepWhileLoading = async () => {
      render(<Host start="labweek-lisbon" />);
      await wait(400);
      queries.detail = { data: undefined, isError: false, refetch: jest.fn() };
      pressWithKeyboard('Next event');
      await act(async () => {});
      expect(screen.getByTestId('event-drawer-skeleton')).toBeInTheDocument();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
      queries.detail = { data: eventResponse(), isError: false, refetch: jest.fn() };
    };
    // A re-render of the host, as the event's answer arriving would cause (`fireEvent.click` moves no focus).
    const poke = () => fireEvent.click(screen.getByRole('button', { name: 'Poke the page' }));

    it('on Close while the event loads, then on the button once the event shows', async () => {
      await stepWhileLoading();
      poke();
      await act(async () => {});
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next event' }));
    });

    it('not taken back once the member has moved focus elsewhere while it loads', async () => {
      await stepWhileLoading();
      const pageButton = screen.getByRole('button', { name: 'Poke the page' });
      pageButton.focus();
      poke();
      await act(async () => {});
      expect(screen.getByRole('button', { name: 'Next event' })).toBeInTheDocument();
      expect(document.activeElement).toBe(pageButton);
    });

    it('a pointer step still leaves focus on the page, as before', async () => {
      render(<Host start="labweek-lisbon" />);
      await wait(400);
      const next = screen.getByRole('button', { name: 'Next event' });
      next.focus();
      fireEvent.click(next, { detail: 1 });
      await act(async () => {});
      expect(document.activeElement).toBe(document.body);
    });
  });
});
