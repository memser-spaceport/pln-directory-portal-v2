import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

/* LAB-3603 R8: the team page's Open Jobs and In review views. The list is presentational, so these cases
   pin what it shows for a given `review` prop; the host's access rule has its own file. */

jest.mock('@/analytics/jobs.analytics', () => ({ useJobsAnalytics: () => ({ onJobClicked: jest.fn() }) }));
jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => ({ onTeamDetailOpenRolesViewAllClicked: jest.fn() }),
}));
jest.mock('@/components/page/jobs/SubmitRoleModal/SubmitRoleModal', () => ({ SubmitRoleModal: () => null }));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow', () => ({
  ReferRoleRow: ({ role }: { role: { uid: string } }) => <div data-testid="role-row">{role.uid}</div>,
}));

import { TeamOpenRoles } from '@/components/page/team-details/TeamOpenRoles';
import type { IJobRole, IJobTeamGroup } from '@/types/jobs.types';

const role = (uid: string, status?: 'IN_REVIEW' | 'LIVE' | 'REJECTED' | 'INACTIVE'): IJobRole => ({
  uid,
  roleTitle: uid,
  roleCategory: null,
  seniority: null,
  location: [],
  workMode: null,
  applyUrl: null,
  lastUpdated: '2026-05-01T00:00:00.000Z',
  postedDate: '2026-05-01T00:00:00.000Z',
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

const group = (roles: IJobRole[]): IJobTeamGroup => ({
  team: { uid: 'team-1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [] },
  totalRoles: roles.length,
  roles,
});

const rows = () => screen.queryAllByTestId('role-row').map((row) => row.textContent);

describe('TeamOpenRoles review views', () => {
  it('shows "Open Jobs (n)" and no tabs to a viewer without review access', () => {
    render(<TeamOpenRoles group={group([role('public')])} userInfo={undefined} />);

    expect(screen.getByText('Open Jobs (1)')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('splits the rows into Open Jobs and In review, with counts', async () => {
    render(
      <TeamOpenRoles
        group={group([role('public'), role('rejected', 'REJECTED'), role('pending', 'IN_REVIEW')])}
        userInfo={undefined}
        review={{ requestedInReview: false, status: 'ready' }}
      />,
    );

    expect(screen.getByText('Jobs')).toBeInTheDocument();
    const open = screen.getByRole('tab', { name: /Open Jobs/ });
    const inReview = screen.getByRole('tab', { name: /In review/ });
    expect(within(open).getByText('1')).toBeInTheDocument();
    expect(within(inReview).getByText('1')).toBeInTheDocument();
    // R1: Open Jobs is the published list. The rejected row stays visible, in its own group.
    expect(rows()).toEqual(['public', 'rejected']);
    expect(screen.getByText('Other statuses (1)')).toBeInTheDocument();

    await userEvent.click(inReview);
    expect(rows()).toEqual(['pending', 'rejected']);
  });

  it('keeps Open Jobs to published rows and puts Rejected and Inactive rows in their own group', () => {
    render(
      <TeamOpenRoles
        group={group([
          role('public'),
          role('live', 'LIVE'),
          role('rejected', 'REJECTED'),
          role('inactive', 'INACTIVE'),
        ])}
        userInfo={undefined}
      />,
    );

    expect(screen.getByText('Open Jobs (2)')).toBeInTheDocument();
    expect(screen.getByText('Other statuses (2)')).toBeInTheDocument();
    expect(rows()).toEqual(['public', 'live', 'rejected', 'inactive']);
  });

  it('opens on In review when the page asked for it', () => {
    render(
      <TeamOpenRoles
        group={group([role('public'), role('pending', 'IN_REVIEW')])}
        userInfo={undefined}
        review={{ requestedInReview: true, status: 'ready' }}
      />,
    );

    expect(screen.getByRole('tab', { name: /In review/ })).toHaveAttribute('aria-selected', 'true');
    expect(rows()).toEqual(['pending']);
  });

  it('applies the request when access arrives after the first render', () => {
    const roles = group([role('public'), role('pending', 'IN_REVIEW')]);
    const { rerender } = render(<TeamOpenRoles group={roles} userInfo={undefined} />);
    expect(rows()).toEqual(['public', 'pending']);

    rerender(
      <TeamOpenRoles group={roles} userInfo={undefined} review={{ requestedInReview: true, status: 'ready' }} />,
    );

    expect(rows()).toEqual(['pending']);
  });

  it('says so when a tab has no jobs', async () => {
    render(
      <TeamOpenRoles group={group([])} userInfo={undefined} review={{ requestedInReview: false, status: 'ready' }} />,
    );

    expect(screen.getByText('There are no open jobs.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /In review/ }));
    expect(screen.getByText('There are no jobs in review.')).toBeInTheDocument();
  });

  it('shows the loading and error states of the private list, with no false 0', () => {
    const { rerender } = render(
      <TeamOpenRoles group={group([])} userInfo={undefined} review={{ requestedInReview: true, status: 'loading' }} />,
    );
    expect(screen.getByText('Loading the jobs in review.')).toBeInTheDocument();
    expect(within(screen.getByRole('tab', { name: /In review/ })).queryByText('0')).not.toBeInTheDocument();

    rerender(
      <TeamOpenRoles group={group([])} userInfo={undefined} review={{ requestedInReview: true, status: 'error' }} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('The jobs in review did not load.');
  });
});
