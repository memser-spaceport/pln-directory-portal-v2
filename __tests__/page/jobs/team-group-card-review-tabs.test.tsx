import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

/* LAB-3603 R12: each card the viewer may review offers All jobs and In review, with its own state. */

jest.mock('@/components/page/team-news/TeamNewsCountChip', () => ({ TeamNewsCountChip: () => null }));
jest.mock('@/components/page/jobs/TeamGroupCard/hooks/useGetFocusTags', () => ({ useGetFocusTags: () => [] }));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow', () => ({
  ReferRoleRow: ({ role }: { role: { uid: string } }) => <li data-testid="row">{role.uid}</li>,
}));
let mockUser: IUserInfo | null = null;
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => mockUser }));

import { TeamGroupCard } from '@/components/page/jobs/TeamGroupCard';
import type { IJobRole, IJobTeamGroup } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';

const role = (uid: string, status?: 'IN_REVIEW' | 'LIVE'): IJobRole => ({
  uid,
  roleTitle: uid,
  roleCategory: null,
  seniority: null,
  location: [],
  workMode: null,
  applyUrl: null,
  lastUpdated: '2026-05-01T00:00:00.000Z',
  postedDate: null,
  detectionDate: null,
  ...(status
    ? {
        listing: {
          status,
          submissionUid: uid,
          jobOpeningUid: null,
          canEdit: false,
          canDecide: false,
          canApprove: false,
          canResubmit: false,
          canSetInactive: false,
        },
      }
    : {}),
});

const group = (uid: string, roles: IJobRole[]): IJobTeamGroup => ({
  team: { uid, name: uid, logoUrl: null, focusAreas: [], subFocusAreas: [] },
  totalRoles: roles.filter((item) => !item.listing).length,
  roles,
});

describe('TeamGroupCard review tabs', () => {
  it('shows only published rows to a viewer who cannot review the team, even with a stale pending payload', () => {
    render(
      <TeamGroupCard
        group={group('a', [role('public'), role('live', 'LIVE'), role('pending', 'IN_REVIEW')])}
        onRoleClick={jest.fn()}
      />,
    );

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText(/in review/i)).not.toBeInTheDocument();
    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['public', 'live']);
  });

  it('shows a Team Admin of the team its private rows, and not those of another team (LAB-3816)', () => {
    mockUser = { uid: 'u1', leadingTeams: [], adminTeams: ['a'] };
    const roles = (prefix: string) => [role(`${prefix}-public`), role(`${prefix}-pending`, 'IN_REVIEW')];
    render(
      <>
        <TeamGroupCard group={group('a', roles('a'))} onRoleClick={jest.fn()} />
        <TeamGroupCard group={group('b', roles('b'))} onRoleClick={jest.fn()} />
      </>,
    );
    mockUser = null;

    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['a-public', 'a-pending', 'b-public']);
  });

  it('counts All jobs and In review, and filters the rows', async () => {
    render(
      <TeamGroupCard
        group={group('a', [role('public'), role('live', 'LIVE'), role('pending', 'IN_REVIEW')])}
        onRoleClick={jest.fn()}
        canReview
      />,
    );

    expect(within(screen.getByRole('tab', { name: /All jobs/ })).getByText('3')).toBeInTheDocument();
    expect(within(screen.getByRole('tab', { name: /In review/ })).getByText('1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /In review/ }));
    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['pending']);

    await userEvent.click(screen.getByRole('tab', { name: /All jobs/ }));
    expect(screen.getAllByTestId('row')).toHaveLength(3);
  });

  it('keeps each card on its own tab', async () => {
    render(
      <>
        <TeamGroupCard
          group={group('a', [role('a-pending', 'IN_REVIEW'), role('a-public')])}
          onRoleClick={jest.fn()}
          canReview
        />
        <TeamGroupCard group={group('b', [role('b-public')])} onRoleClick={jest.fn()} canReview />
      </>,
    );
    const [first, second] = screen.getAllByRole('article');

    expect(within(second).queryByRole('tab')).not.toBeInTheDocument();

    await userEvent.click(within(first).getByRole('tab', { name: /In review/ }));

    expect(
      within(first)
        .getAllByTestId('row')
        .map((row) => row.textContent),
    ).toEqual(['a-pending']);
    expect(
      within(second)
        .getAllByTestId('row')
        .map((row) => row.textContent),
    ).toEqual(['b-public']);
  });

  it('hides the tabs when the viewer can review the team but no job is in review', () => {
    render(<TeamGroupCard group={group('a', [role('public')])} onRoleClick={jest.fn()} canReview />);

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['public']);
  });
});
