import '@testing-library/jest-dom';
import React from 'react';
import { act, render, screen } from '@testing-library/react';

/*
 * LAB-3673: the Jobs drawer leaves with the shared Drawer's exit. The controller keeps it mounted, closed, on the role
 * it showed until the exit has played; a drawer opened again (another role, or the same one during the exit) is a new
 * one, so no state of the last carries over.
 */

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/jobs',
}));
jest.mock('@/analytics/jobs.analytics', () => ({ useJobsAnalytics: () => ({}) }));
jest.mock('@/services/jobs/hooks/useJobInterests', () => ({
  useToggleJobInterest: () => ({ mutate: jest.fn() }),
  useRoleInterest: () => ({}),
}));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({}),
  useMutation: () => ({ mutate: jest.fn(), mutateAsync: async () => ({}) }),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({}) }));
jest.mock('@/services/jobs/hooks/useJobApplications', () => ({ useRoleApplication: () => undefined }));
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({ useJobSubmissionActions: () => ({ inactive: {} }) }));
jest.mock('@/services/follow/hooks/useFollowedTeamUids', () => ({ useRememberTeamFollowed: () => jest.fn() }));
jest.mock('@/analytics/follow.analytics', () => ({ useFollowAnalytics: () => ({}) }));

const mockAnnouncement = jest.fn();
jest.mock('@/components/page/jobs/CandidatesAnnouncement/ProfileVisibilityAnnouncement', () => ({
  ProfileVisibilityAnnouncement: (props: { flowIsOpen: boolean }) => {
    mockAnnouncement(props.flowIsOpen);
    return null;
  },
}));

/* Every `dynamic()` here is this stub; only the flow drawer gets `at`. Each mount gets its own id. */
let mockMounts = 0;
const mockExits: Array<() => void> = [];
jest.mock('next/dynamic', () => () => {
  const { useState } = jest.requireActual('react');
  return function MockDynamic(props: {
    at?: string;
    open: boolean;
    target?: { role: { uid: string } };
    coverLetter?: string;
    onExitComplete?: () => void;
  }) {
    const [id] = useState(() => ++mockMounts);
    if (props.at === undefined) return null;
    if (props.onExitComplete) mockExits[id] = props.onExitComplete;
    return (
      <div
        data-testid="flow-drawer"
        data-id={id}
        data-open={String(props.open)}
        data-role={props.target?.role.uid}
        data-at={props.at}
        data-letter={props.coverLetter}
      />
    );
  };
});

import { JobApplyFlowController } from '@/components/page/jobs/JobApplyFlowController/JobApplyFlowController';
import type { ApplyFlowState } from '@/components/page/jobs/hooks/useJobApplyFlow';
import type { IJobRole, IJobTeam } from '@/types/jobs.types';

const team = { uid: 'team-1', name: 'Team One' } as unknown as IJobTeam;
const roleFor = (uid: string) => ({ uid }) as unknown as IJobRole;
const flowOn = (uid: string, extra: Partial<Extract<ApplyFlowState, { step: 'flow' }>> = {}): ApplyFlowState => ({
  step: 'flow',
  target: { role: roleFor(uid), teamId: team.uid, teamName: team.name, team },
  at: 'review',
  coverLetterDraft: '',
  ...extra,
});
const IDLE: ApplyFlowState = { step: 'idle' };

const viewer = {
  viewer: 'member',
  verdict: 'allowed',
  memberUid: 'm-1',
  profileComplete: true,
  candidate: {},
} as never;
const ui = (state: ApplyFlowState) => (
  <JobApplyFlowController
    flow={{ state, close: jest.fn(), onApply: jest.fn(), goToStep: jest.fn() } as never}
    viewer={viewer}
    isLoggedIn
    userInfo={undefined}
    source="job-board"
  />
);
const drawer = () => screen.queryByTestId('flow-drawer');
const exitOf = (el: HTMLElement | null) => mockExits[Number(el?.getAttribute('data-id'))];

beforeEach(() => {
  mockMounts = 0;
  mockExits.length = 0;
  mockAnnouncement.mockClear();
});

it('keeps the drawer, closed and on the same role and step, until its exit has played', () => {
  const { rerender } = render(ui(flowOn('role-a', { at: 'application', coverLetterDraft: 'Hi' })));
  const open = drawer();
  expect(open).toHaveAttribute('data-open', 'true');

  rerender(ui(IDLE));
  expect(drawer()).toBe(open);
  expect(drawer()).toHaveAttribute('data-open', 'false');
  expect(drawer()).toHaveAttribute('data-role', 'role-a');
  expect(drawer()).toHaveAttribute('data-at', 'application');
  expect(drawer()).toHaveAttribute('data-letter', 'Hi');
  // The visibility announcement waits until the drawer has gone.
  expect(mockAnnouncement).toHaveBeenLastCalledWith(true);

  act(() => exitOf(drawer())());
  expect(drawer()).toBeNull();
  expect(mockAnnouncement).toHaveBeenLastCalledWith(false);
});

it('opens a new drawer for the next role after the exit, with nothing of the last', () => {
  const { rerender } = render(ui(flowOn('role-a', { at: 'application', coverLetterDraft: 'Hi' })));
  const first = drawer()?.getAttribute('data-id');
  rerender(ui(IDLE));
  act(() => exitOf(drawer())());
  rerender(ui(flowOn('role-b')));
  expect(drawer()?.getAttribute('data-id')).not.toBe(first);
  expect(drawer()).toHaveAttribute('data-open', 'true');
  expect(drawer()).toHaveAttribute('data-role', 'role-b');
  expect(drawer()).toHaveAttribute('data-letter', '');
});

it.each(['role-a', 'role-b'])('opens a new drawer on %s when it is opened again during the exit', (uid) => {
  const { rerender } = render(ui(flowOn('role-a')));
  const first = drawer()?.getAttribute('data-id');
  rerender(ui(IDLE));
  rerender(ui(flowOn(uid)));
  expect(screen.getAllByTestId('flow-drawer')).toHaveLength(1);
  expect(drawer()?.getAttribute('data-id')).not.toBe(first);
  expect(drawer()).toHaveAttribute('data-open', 'true');
  expect(drawer()).toHaveAttribute('data-role', uid);
  // The old drawer's late exit does not take the new one away.
  act(() => mockExits[Number(first)]?.());
  expect(drawer()).toHaveAttribute('data-open', 'true');
});

it('keeps the same drawer while the flow moves between its steps', () => {
  const { rerender } = render(ui(flowOn('role-a')));
  const first = drawer()?.getAttribute('data-id');
  rerender(ui(flowOn('role-a', { at: 'profile' })));
  rerender(ui(flowOn('role-a', { at: 'application', coverLetterDraft: 'Hello' })));
  expect(drawer()?.getAttribute('data-id')).toBe(first);
  expect(drawer()).toHaveAttribute('data-at', 'application');
});

it('takes a closed drawer away after 600ms if its exit never reports', () => {
  jest.useFakeTimers();
  try {
    const { rerender } = render(ui(flowOn('role-a')));
    rerender(ui(IDLE));
    act(() => jest.advanceTimersByTime(550));
    expect(drawer()).toHaveAttribute('data-open', 'false');
    act(() => jest.advanceTimersByTime(100));
    expect(drawer()).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it('does not take away a drawer opened again during the exit', () => {
  jest.useFakeTimers();
  try {
    const { rerender } = render(ui(flowOn('role-a')));
    rerender(ui(IDLE));
    rerender(ui(flowOn('role-b')));
    act(() => jest.advanceTimersByTime(2000));
    expect(drawer()).toHaveAttribute('data-open', 'true');
    expect(drawer()).toHaveAttribute('data-role', 'role-b');
  } finally {
    jest.useRealTimers();
  }
});
