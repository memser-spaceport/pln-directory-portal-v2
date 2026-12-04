/**
 * LAB-3534 (R5): the F1 email's Events link is `/teams/{uid}?utm_…#events`. The team profile's Events section carries
 * `id="events"` and brings itself into view on arrival, also when it mounts after the browser looked for the fragment
 * (a signed-in viewer's events load on the client) and while the sections above it still grow.
 */
import { act, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('@/components/page/events/EventDrawer', () => ({
  ...jest.requireActual('@/components/page/events/EventDrawer/toast'),
  EventDrawer: () => null,
}));
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({ usePrefetchEventDetail: () => jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn() } }));

import { TeamEventsSection, type TeamEventsSectionProps } from '@/components/page/team-details/TeamEventsSection';
import { HASH_ARRIVAL_SETTLE_MS } from '@/hooks/useScrollToHashOnArrival';
import {
  TEAM_NAME,
  TEAM_PAST,
  TEAM_UPCOMING,
} from '@/components/page/team-details/TeamEventsSection/TeamEventsSection.fixtures';

/* jsdom has no layout: the scroll is a stand-in, and so is the page moving under the section (content above it
   growing, or the header stack growing so the section sits under it). */
const scrollIntoView = jest.fn();
const pageMoves = (container: HTMLElement) => {
  const section = container.querySelector('#events') as HTMLElement;
  jest.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: 300 } as DOMRect);
  act(() => jest.advanceTimersByTime(50));
};

beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

beforeEach(() => {
  jest.useFakeTimers();
  scrollIntoView.mockClear();
  window.history.replaceState(null, '', '/teams/team-1?utm_source=activation_email#events');
});

afterEach(() => {
  jest.useRealTimers();
  window.history.replaceState(null, '', '/');
});

const props = (over: Partial<TeamEventsSectionProps> = {}): TeamEventsSectionProps => ({
  teamName: TEAM_NAME,
  upcoming: TEAM_UPCOMING,
  upcomingTotal: TEAM_UPCOMING.length,
  past: TEAM_PAST,
  pastTotal: TEAM_PAST.length,
  ...over,
});
const NO_EVENTS = { upcoming: [], upcomingTotal: 0, past: [], pastTotal: 0 };

/** The section's own element, scrolled into view instantly (body scrolls smoothly by default) and to its top. */
const scrolledToSection = (container: HTMLElement) => {
  expect(scrollIntoView).toHaveBeenCalled();
  expect(scrollIntoView.mock.contexts.at(-1)).toBe(container.querySelector('#events'));
  expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'start', behavior: 'instant' });
};

describe('Team profile Events anchor (LAB-3534)', () => {
  it('carries id="events", with a scroll margin that clears the header stack', () => {
    window.history.replaceState(null, '', '/teams/team-1');
    const { container } = render(<TeamEventsSection {...props()} />);

    expect(container.querySelector('#events')).toHaveTextContent('Events');
    expect(container.querySelector('#events')).toHaveClass('anchor');
  });

  it('scrolls itself into view when the page was opened with #events', () => {
    const { container } = render(<TeamEventsSection {...props()} />);

    scrolledToSection(container);
  });

  it('does not scroll on an ordinary visit, or for another fragment', () => {
    window.history.replaceState(null, '', '/teams/team-1');
    const { unmount } = render(<TeamEventsSection {...props()} />);
    unmount();
    window.history.replaceState(null, '', '/teams/team-1#news');
    render(<TeamEventsSection {...props()} />);

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls once the section appears, when it had nothing to show at first', () => {
    const { container, rerender } = render(<TeamEventsSection {...props(NO_EVENTS)} />);
    expect(container.querySelector('#events')).toBeNull();
    expect(scrollIntoView).not.toHaveBeenCalled();

    rerender(<TeamEventsSection {...props({ past: [], pastTotal: 0 })} />);

    scrolledToSection(container);
  });

  it('holds still while the page settles: no extra scrolls while the section is in place', () => {
    render(<TeamEventsSection {...props()} />);
    scrollIntoView.mockClear();

    act(() => jest.advanceTimersByTime(500));

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls back when the page moves under it, for the settle window only', () => {
    const { container } = render(<TeamEventsSection {...props()} />);
    scrollIntoView.mockClear();

    pageMoves(container);
    expect(scrollIntoView).toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(HASH_ARRIVAL_SETTLE_MS));
    scrollIntoView.mockClear();
    act(() => jest.advanceTimersByTime(500));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('lets the reader scroll away: their wheel ends the hold', () => {
    const { container, rerender } = render(<TeamEventsSection {...props()} />);
    scrollIntoView.mockClear();

    fireEvent.wheel(window);
    pageMoves(container);
    rerender(<TeamEventsSection {...props({ upcoming: [], upcomingTotal: 0 })} />);

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(container.querySelector('#events')).toBeInTheDocument();
  });
});
