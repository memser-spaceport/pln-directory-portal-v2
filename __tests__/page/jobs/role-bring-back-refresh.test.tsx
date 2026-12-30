jest.unmock('@tanstack/react-query');

import { useMemo } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';

/**
 * LAB-3593 R2: after "Bring back" succeeds, the board row shows the status the
 * API returned, with no page reload. The list read after the write never
 * answers here, so the row can only change from the write's own response.
 */

const analytics = {
  onJobClicked: jest.fn(),
  onJobReferClicked: jest.fn(),
  onJobReferShared: jest.fn(),
  onJobReferShareMenuOpened: jest.fn(),
};
jest.mock('@/analytics/jobs.analytics', () => ({ useJobsAnalytics: () => analytics }));
jest.mock('@/prototypes/entries/job-board/components/ReferModal/ReferModal', () => ({ ReferModal: () => null }));
jest.mock('@/services/jobs/hooks/useJobApplications', () => ({ useRoleApplication: () => null }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

type Status = 'INACTIVE' | 'LIVE' | 'CLOSED';
const api = { writeStatus: 'LIVE' as Status, listReads: 0, calls: [] as Array<{ url: string; init: RequestInit }> };

const item = (status: Status) => ({
  uid: 'sub-1',
  submissionUid: 'sub-1',
  jobOpeningUid: 'job-1',
  teamUid: 'team-1',
  teamName: 'Acme',
  title: 'Protocol Engineer',
  status,
  roleCategory: 'Engineering',
  seniority: null,
  workMode: null,
  location: [],
  descriptionHtml: null,
  applyUrl: null,
  isManual: true,
  canEdit: true,
  canDecide: false,
  canSetInactive: status === 'LIVE' || status === 'INACTIVE',
});

jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: jest.fn((url: string, init: RequestInit) => {
    api.calls.push({ url, init });
    const json = (body: unknown) => Promise.resolve({ ok: true, json: async () => body });
    if (url.endsWith('/job-1/inactive')) return json(item(api.writeStatus));
    if (url.includes('/submissions?')) {
      api.listReads += 1;
      /* The first read answers. Every read after the write hangs, as a slow or stale read would. */
      return api.listReads === 1 ? json({ items: [item('INACTIVE')] }) : new Promise(() => undefined);
    }
    return json({});
  }),
}));

import { ReferRoleRow } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow';
import { mergePrivateRoles } from '@/services/jobs/job-submissions';
import { useJobSubmissions } from '@/services/jobs/hooks/useJobSubmissions';
import { JobsQueryKey } from '@/services/jobs/constants';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IJobTeamGroup } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';

const ADMIN = {
  uid: 'admin-1',
  name: 'Admin',
  email: 'a@example.com',
  roles: ['DIRECTORYADMIN'],
} as unknown as IUserInfo;

/* The public board, which the write does not change before its own refetch. */
const PUBLIC: IJobTeamGroup[] = [
  {
    team: { uid: 'team-1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [] },
    totalRoles: 1,
    roles: [
      {
        uid: 'job-1',
        roleTitle: 'Protocol Engineer',
        roleCategory: 'Engineering',
        seniority: null,
        location: [],
        workMode: null,
        applyUrl: null,
        lastUpdated: '2026-12-01T00:00:00.000Z',
        postedDate: '2026-12-01T00:00:00.000Z',
        detectionDate: null,
      },
    ],
  },
];

function Board() {
  const list = useQuery({ queryKey: [JobsQueryKey.List, ''], queryFn: async () => PUBLIC, staleTime: Infinity });
  const submissions = useJobSubmissions(true);
  const groups = useMemo(() => mergePrivateRoles(list.data ?? [], submissions.data), [list.data, submissions.data]);
  const role = groups[0]?.roles.find((row) => row.uid === 'job-1');
  if (!role) return <div>no row</div>;
  return <ReferRoleRow role={role} teamId="team-1" teamName="Acme" currentUser={ADMIN} source="job-board" />;
}

const renderBoard = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Board />
    </QueryClientProvider>,
  );
};

const openMenu = async () => {
  await userEvent.click(screen.getByRole('button', { name: /Actions for Protocol Engineer/ }));
  return screen.findByRole('menu');
};

beforeEach(() => {
  api.listReads = 0;
  api.calls = [];
  // LAB-3603: the private list cache is keyed by the signed-in viewer, so the store needs one.
  useCurrentUserStore.getState().actions.setCurrentUser(ADMIN);
});

describe('Bring back on a board row (LAB-3593)', () => {
  it('drops the Inactive badge and the Bring back item when the API answers LIVE', async () => {
    api.writeStatus = 'LIVE';
    renderBoard();
    expect(await screen.findByText('Inactive')).toBeInTheDocument();

    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Bring back' }));

    await waitFor(() => expect(screen.queryByText('Inactive')).not.toBeInTheDocument());
    const menu = await openMenu();
    expect(within(menu).queryByRole('menuitem', { name: 'Bring back' })).not.toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Mark inactive' })).toBeInTheDocument();
    /* The list was read again after the write, but that read never answered. */
    expect(api.listReads).toBeGreaterThan(1);
  });

  it('shows Closed when the crawler closed the role', async () => {
    api.writeStatus = 'CLOSED';
    renderBoard();
    expect(await screen.findByText('Inactive')).toBeInTheDocument();

    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Bring back' }));

    expect(await screen.findByText('Closed')).toBeInTheDocument();
    expect(screen.queryByText('Inactive')).not.toBeInTheDocument();
    const menu = await openMenu();
    expect(within(menu).queryByRole('menuitem', { name: /Bring back|Mark inactive/ })).not.toBeInTheDocument();
  });

  it('lets a Team Admin hide a public role of their team, not of another one (LAB-3816)', async () => {
    const teamAdmin = { uid: 'u1', roles: [], leadingTeams: [], adminTeams: ['team-1'] } as IUserInfo;
    const row = (teamId: string, name: string) => (
      <ReferRoleRow
        role={{ ...PUBLIC[0].roles[0], uid: teamId, roleTitle: name }}
        teamId={teamId}
        teamName="Acme"
        currentUser={teamAdmin}
        source="job-board"
      />
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        {row('team-1', 'Protocol Engineer')}
        {row('team-2', 'Rust Engineer')}
      </QueryClientProvider>,
    );

    expect(within(await openMenu()).getByRole('menuitem', { name: 'Mark inactive' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actions for Rust Engineer/ })).not.toBeInTheDocument();
  });

  it('never reads the private list from the HTTP cache', async () => {
    renderBoard();
    await screen.findByText('Inactive');

    const read = api.calls.find((call) => call.url.includes('/submissions?'));
    expect(read?.init.cache).toBe('no-store');
    await act(async () => undefined);
  });
});
