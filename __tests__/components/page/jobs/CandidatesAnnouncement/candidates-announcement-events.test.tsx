/** LAB-3798: the view and the dismissal of the Candidates launch modal. All PostHog calls go to a mock. */
import '@testing-library/jest-dom';
import React from 'react';
import Cookies from 'js-cookie';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CandidatesAnnouncement } from '@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncement';
import { useCurrentUserStore } from '@/services/auth/store';
import { CANDIDATES_ANNOUNCEMENT_LINK, readCandidatePoolArrival } from '@/services/jobs/candidate-pool.logic';
import { SESSION_MARKER_COOKIE } from '@/utils/sessionCookies';
import { getUiFlag, setUiFlag } from '@/utils/uiFlags';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/utils/uiFlags', () => ({ getUiFlag: jest.fn(), setUiFlag: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const mockCapture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture: mockCapture }) }));

AbortSignal.timeout = (() => new AbortController().signal) as never;

const mockPush = jest.fn();
let mockPathname = '/teams';
jest.mock('next/navigation', () => {
  const router = { push: (...args: unknown[]) => mockPush(...args) };
  return {
    useRouter: () => router,
    usePathname: () => mockPathname,
    useSearchParams: () => new URLSearchParams(''),
  };
});

const VIEWED = 'job-candidates-announcement-modal-viewed';
const DISMISSED = 'job-candidates-announcement-modal-dismissed';

let serverFlags: Record<string, true>;
const mockFetch = jest.fn();
const json = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const settle = async () => {
  for (let i = 0; i < 5; i += 1) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
};

// The modal remembers its view for each member for the page load, so each test signs in a new member.
let memberIndex = 0;

const show = async () => {
  const client = new QueryClient();
  const tree = () => (
    <QueryClientProvider client={client}>
      <CandidatesAnnouncement />
    </QueryClientProvider>
  );
  const view = render(tree());
  await settle();
  return {
    ...view,
    again: async () => {
      view.rerender(tree());
      await settle();
    },
    remount: async () => {
      view.unmount();
      render(tree());
      await settle();
    },
  };
};

const dialog = () => screen.queryByRole('dialog', { name: 'Find candidates for your roles' });
const button = (name: string) => within(dialog()!).getByRole('button', { name });
const names = () => mockCapture.mock.calls.map(([name]) => name);

beforeEach(() => {
  jest.clearAllMocks();
  memberIndex += 1;
  mockPathname = '/teams';
  serverFlags = {};
  (getUiFlag as jest.Mock).mockResolvedValue(false);
  (setUiFlag as jest.Mock).mockResolvedValue(undefined);
  mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/v1/candidate-pool/announcement')) return json(200, { show: true });
    if (url.endsWith('/ui-flags')) {
      if (init?.method === 'PATCH') serverFlags = { ...serverFlags, ...JSON.parse(String(init.body)) };
      return json(200, serverFlags);
    }
    return json(500, {});
  });
  global.fetch = mockFetch as never;
  Cookies.set('authToken', '"token-1"');
  Cookies.set(SESSION_MARKER_COOKIE, '1');
  useCurrentUserStore.setState({
    currentUser: { uid: `lead-${memberIndex}`, email: 'lead@example.test', name: 'Lead Example' } as never,
    isHydrated: true,
  });
});

afterEach(() => {
  Object.keys(Cookies.get()).forEach((name) => Cookies.remove(name));
  document.querySelectorAll('[data-test-layer]').forEach((el) => el.remove());
});

describe('job-candidates-announcement-modal-viewed', () => {
  it('sends one view with no properties when the modal shows', async () => {
    await show();
    expect(dialog()).toBeInTheDocument();
    expect(mockCapture.mock.calls).toEqual([[VIEWED, {}]]);
  });

  it('sends no second view on a re-render, a client navigation or a remount', async () => {
    const view = await show();
    await view.again();
    mockPathname = '/members';
    await view.again();
    await view.remount();
    expect(names()).toEqual([VIEWED]);
  });

  it('sends no second view after the modal steps aside and shows again, and no dismissal', async () => {
    const host = document.createElement('div');
    host.setAttribute('data-test-layer', '');
    host.innerHTML = '<dialog></dialog>';
    document.body.appendChild(host);
    await show();
    expect(dialog()).toBeInTheDocument();

    const native = host.querySelector('dialog')!;
    act(() => native.setAttribute('open', ''));
    await waitFor(() => expect(dialog()).toBeNull());
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => native.removeAttribute('open'));
    await settle();
    expect(dialog()).toBeInTheDocument();
    expect(names()).toEqual([VIEWED]);
  });

  it('sends nothing to a member who opens /jobs/candidates while the modal is due', async () => {
    mockPathname = '/jobs/candidates';
    await show();
    expect(dialog()).toBeNull();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('sends nothing while another dialog holds the modal back', async () => {
    const host = document.createElement('div');
    host.setAttribute('data-test-layer', '');
    host.innerHTML = '<div data-modal></div>';
    document.body.appendChild(host);
    await show();
    expect(dialog()).toBeNull();
    expect(mockCapture).not.toHaveBeenCalled();
  });
});

describe('job-candidates-announcement-modal-dismissed', () => {
  it.each<[string, () => void, string]>([
    ['Not now', () => fireEvent.click(button('Not now')), 'not-now'],
    ['the X', () => fireEvent.click(button('Close')), 'close-button'],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' }), 'escape-or-backdrop'],
    ['the backdrop', () => fireEvent.click(document.querySelector('[data-modal]')!), 'escape-or-backdrop'],
  ])('sends one dismissal for %s, also on a double press', async (_, close, dismiss_method) => {
    await show();
    act(() => {
      close();
      close();
    });
    await settle();
    expect(mockCapture.mock.calls).toEqual([
      [VIEWED, {}],
      [DISMISSED, { dismiss_method }],
    ]);
  });

  it('sends no dismissal for Browse candidates, which keeps the tagged link', async () => {
    await show();
    fireEvent.click(button('Browse candidates'));
    await settle();
    expect(names()).toEqual([VIEWED]);
    expect(mockPush.mock.calls).toEqual([[CANDIDATES_ANNOUNCEMENT_LINK]]);
    // The Candidates page reads this link as source 'modal' for `job-candidates-pool-landed`.
    const arrival = readCandidatePoolArrival(new URL(CANDIDATES_ANNOUNCEMENT_LINK, 'https://x.test').searchParams);
    expect(arrival.source).toBe('modal');
  });

  it('sends no dismissal when the app marks it seen on the Candidates page', async () => {
    const view = await show();
    mockPathname = '/jobs/candidates';
    await view.again();
    expect(Object.keys(serverFlags)).toEqual(['candidates_announcement']);
    expect(names()).toEqual([VIEWED]);
  });
});

describe('the payload', () => {
  it('holds no member field, name or email', async () => {
    await show();
    fireEvent.click(button('Not now'));
    await settle();
    expect(mockCapture).toHaveBeenCalledTimes(2);
    for (const [, payload] of mockCapture.mock.calls) {
      expect(Object.keys(payload).filter((key) => key.startsWith('loggedInUser'))).toEqual([]);
      expect(JSON.stringify(payload)).not.toMatch(/lead@example|Lead Example|lead-\d/);
    }
  });
});
