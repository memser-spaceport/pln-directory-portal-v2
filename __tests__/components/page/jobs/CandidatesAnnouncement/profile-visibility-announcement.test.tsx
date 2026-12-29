import '@testing-library/jest-dom';
import React from 'react';
import Cookies from 'js-cookie';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';
import { SESSION_MARKER_COOKIE } from '@/utils/sessionCookies';
import { getUiFlag, setUiFlag } from '@/utils/uiFlags';

/**
 * LAB-3747: "How teams find your profile", through the controller that hosts it, with the real React Query and the real
 * flags request.
 */

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/utils/uiFlags', () => ({ getUiFlag: jest.fn(), setUiFlag: jest.fn() }));
/* Closed, it reports its exit at once, as the real one does once its exit has played (LAB-3673). */
jest.mock('@/components/page/jobs/JobApplyFlowDrawer/JobApplyFlowDrawer', () => ({
  JobApplyFlowDrawer: function MockFlowDrawer({
    open,
    onExitComplete,
  }: {
    open: boolean;
    onExitComplete?: () => void;
  }) {
    const { useEffect } = jest.requireActual('react');
    useEffect(() => {
      if (!open) onExitComplete?.();
    }, [open, onExitComplete]);
    return null;
  },
}));
jest.mock('@/components/page/jobs/JobProfileDrawer/JobProfileDrawer', () => ({ JobProfileDrawer: () => null }));

const mockCapture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture: mockCapture }) }));

const mockStoredCv = jest.fn();
jest.mock('@/services/members/cv-import.service', () => ({
  ...jest.requireActual('@/services/members/cv-import.service'),
  getStoredCv: () => mockStoredCv(),
}));

AbortSignal.timeout = (() => new AbortController().signal) as never;

let mockPathname = '/jobs';
let mockSearch = '';
jest.mock('next/navigation', () => {
  const router = { push: jest.fn(), refresh: jest.fn() };
  return {
    useRouter: () => router,
    usePathname: () => mockPathname,
    useSearchParams: () => new URLSearchParams(mockSearch),
  };
});

import { JobApplyFlowController } from '@/components/page/jobs/JobApplyFlowController/JobApplyFlowController';

const FLAG = 'profile_visibility_announcement';
const TITLE = 'How teams find your profile';
const VIEWED = 'job-profile-visibility-modal-viewed';
const DISMISSED = 'job-profile-visibility-modal-dismissed';
const BOARD_EVENT = { viewer_state: 'profile-ready', source: 'job-board', entry: 'board-visit', has_cv: false };
const CANDIDATE = { name: 'Ada Example', role: 'Protocol Engineer', imageUrl: null };
const FLOW = { step: 'flow', at: 'profile', target: { role: { uid: 'r1' }, team: {}, teamId: 't1' } };

let serverFlags: Record<string, true>;
let memberIndex = 0;
const memberUid = () => `m${memberIndex}`;
const mockFetch = jest.fn();
const onUpdateProfile = jest.fn();

const flagWrites = () =>
  mockFetch.mock.calls.filter(([, init]) => init?.method === 'PATCH').map(([, init]) => JSON.parse(String(init.body)));

const settle = async () => {
  for (let i = 0; i < 6; i += 1) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
};

type Host = { state?: object; candidate?: typeof CANDIDATE | null; source?: string };

const show = async (first: Host = {}) => {
  const client = new QueryClient();
  const tree = ({ state = { step: 'idle' }, candidate = CANDIDATE, source = 'job-board' }: Host) => (
    <QueryClientProvider client={client}>
      <JobApplyFlowController
        flow={{ state, onUpdateProfile } as never}
        viewer={{ viewer: 'profile-ready', verdict: 'pending', memberUid: memberUid(), candidate } as never}
        isLoggedIn
        userInfo={undefined}
        source={source as never}
      />
    </QueryClientProvider>
  );
  const view = render(tree(first));
  await settle();
  return {
    unmount: view.unmount,
    to: async (next: Host) => {
      view.rerender(tree(next));
      await settle();
    },
  };
};

const dialog = () => screen.queryByRole('dialog', { name: TITLE });
const button = (name: string) => within(dialog()!).getByRole('button', { name });
const texts = (selector: string) => Array.from(dialog()!.querySelectorAll(selector)).map((el) => el.textContent);

beforeEach(() => {
  jest.clearAllMocks();
  memberIndex += 1;
  mockPathname = '/jobs';
  mockSearch = '';
  serverFlags = {};
  mockStoredCv.mockResolvedValue(null);
  (getUiFlag as jest.Mock).mockResolvedValue(false);
  (setUiFlag as jest.Mock).mockResolvedValue(undefined);
  mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/ui-flags') && init?.method === 'PATCH')
      serverFlags = { ...serverFlags, ...JSON.parse(String(init.body)) };
    const body = url.endsWith('/ui-flags') ? serverFlags : { show: false };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  global.fetch = mockFetch as never;
  Cookies.set('authToken', '"token-1"');
  Cookies.set(SESSION_MARKER_COOKIE, '1');
  useCurrentUserStore.setState({
    currentUser: { uid: memberUid(), email: 'ada@example.test', name: 'Ada Example' } as never,
    isHydrated: true,
  });
});

afterEach(() => {
  Object.keys(Cookies.get()).forEach((name) => Cookies.remove(name));
  document.querySelectorAll('[data-test-layer]').forEach((el) => el.remove());
});

describe('what it says', () => {
  const PARAGRAPH =
    'Only eligible founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles.';

  it.each([
    ['no CV', async () => null, 'Add your CV', 'Add your CV', ''],
    ['a CV', async () => ({ fileName: 'cv.pdf' }), 'Keep your profile up to date', 'Add more details', 'CV'],
    [
      'a CV request that failed',
      async () => {
        throw new Error('500');
      },
      'Update profile',
      'Add more details',
      '',
    ],
  ])('with %s', async (_, answer, action, second, badge) => {
    mockStoredCv.mockImplementation(answer);
    await show();
    expect(texts('p')).toEqual([PARAGRAPH]);
    expect(texts('ol li')).toEqual([
      '1Create your profileYou are on the list among other candidates.',
      `2${second}More details move you higher among qualified candidates.`,
      '3Hear from teamsApply to roles, or teams reach out to you.',
    ]);
    expect(texts('button')).toEqual(['', 'Not now', action]);
    // Nothing about an AI summary: not everyone gets one yet (LAB-3740).
    expect(texts('ul li')[0]).toBe(`Ada ExampleYouProtocol Engineer${badge}`);
    expect(texts('ul li')).toHaveLength(3);
  });

  it('waits for the CV answer', async () => {
    mockStoredCv.mockReturnValue(new Promise(() => {}));
    await show();
    expect(dialog()).toBeNull();
    expect(mockCapture).not.toHaveBeenCalled();
  });
});

describe('when it shows', () => {
  it('shows on the first visit to the board, and showing it is not seeing it', async () => {
    const view = await show();
    expect(dialog()).toBeInTheDocument();
    expect(flagWrites()).toEqual([]);
    await view.to({});
    expect(mockCapture.mock.calls).toEqual([[VIEWED, BOARD_EVENT]]);
  });

  it('does not show to a member who saw it on another device', async () => {
    serverFlags = { [FLAG]: true };
    await show();
    expect(dialog()).toBeNull();
  });

  it('does not show to anyone the Candidates page does not list', async () => {
    await show({ candidate: null });
    expect(dialog()).toBeNull();
    expect(flagWrites()).toEqual([]);
  });

  it.each([
    ['a role page', '/jobs/openings/r1', 'job-board'],
    ['a team profile', '/teams/t1', 'team-profile'],
  ])('does not show on %s, unless the member signed up there', async (_, pathname, source) => {
    mockPathname = pathname;
    const view = await show({ source });
    expect(dialog()).toBeNull();
    // A team profile does not ask about the CV of everyone who passes by.
    expect(mockStoredCv).toHaveBeenCalledTimes(source === 'team-profile' ? 0 : 1);

    // Someone who only opened a job there and closed it did not sign up.
    await view.to({ source, state: FLOW });
    await view.to({ source });
    expect(dialog()).toBeNull();

    await view.to({ source, state: { ...FLOW, justSignedUp: true } });
    expect(dialog()).toBeNull();
    await view.to({ source });
    expect(dialog()).toBeInTheDocument();
    expect(mockCapture.mock.calls).toEqual([[VIEWED, { ...BOARD_EVENT, source, entry: 'after-sign-up' }]]);
  });

  it.each([
    ['the apply flow', FLOW],
    ['the profile', { step: 'profile-only' }],
  ])('waits until %s closes, also before its drawer has loaded', async (_, state) => {
    const view = await show({ state });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(dialog()).toBeNull();
    await view.to({});
    expect(dialog()).toBeInTheDocument();
  });

  /* The param stays in `useSearchParams` for good: the board removes it with `replaceState`, which Next does not see. */
  it.each(['applyTo=r1', 'job=r1'])('waits for the flow that ?%s opens, and shows once it closes', async (search) => {
    mockSearch = search;
    const view = await show();
    expect(dialog()).toBeNull();
    await view.to({ state: FLOW });
    expect(dialog()).toBeNull();
    await view.to({});
    expect(dialog()).toBeInTheDocument();
  });

  it('comes back, still unseen, when the page is built again under it', async () => {
    const view = await show();
    expect(dialog()).toBeInTheDocument();
    view.unmount();
    await show();
    expect(dialog()).toBeInTheDocument();
    expect(flagWrites()).toEqual([]);
    expect(mockCapture.mock.calls).toEqual([[VIEWED, BOARD_EVENT]]);
  });

  it('steps aside for another dialog, still unseen', async () => {
    await show();
    const layer = document.createElement('div');
    layer.setAttribute('data-test-layer', '');
    layer.setAttribute('data-modal', '');
    act(() => void document.body.append(layer));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(flagWrites()).toEqual([]);
    act(() => layer.remove());
    await settle();
    expect(dialog()).toBeInTheDocument();
    expect(mockCapture.mock.calls).toEqual([[VIEWED, BOARD_EVENT]]);
  });
});

describe('closing it', () => {
  it.each<[string, () => void, string]>([
    ['Not now', () => fireEvent.click(button('Not now')), 'not-now'],
    ['the X', () => fireEvent.click(button('Close')), 'close-button'],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' }), 'escape-or-backdrop'],
    ['the backdrop', () => fireEvent.click(document.querySelector('[data-modal]')!), 'escape-or-backdrop'],
  ])('counts as seen, once, with %s', async (_, close, dismiss_method) => {
    await show();
    act(() => {
      close();
      close();
    });
    await settle();
    expect(flagWrites()).toEqual([{ [FLAG]: true }]);
    expect(onUpdateProfile).not.toHaveBeenCalled();
    expect(mockCapture.mock.calls).toEqual([
      [VIEWED, BOARD_EVENT],
      [DISMISSED, { ...BOARD_EVENT, dismiss_method }],
    ]);
  });

  it('opens the profile once from the button, also on a double click', async () => {
    await show();
    const action = button('Add your CV');
    fireEvent.click(action);
    fireEvent.click(action);
    await settle();
    expect(onUpdateProfile.mock.calls).toEqual([['candidates-modal']]);
    expect(flagWrites()).toEqual([{ [FLAG]: true }]);
    expect(mockCapture.mock.calls).toEqual([[VIEWED, BOARD_EVENT]]);
  });
});
