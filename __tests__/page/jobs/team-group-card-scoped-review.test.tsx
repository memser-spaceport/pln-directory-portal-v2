import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

/* LAB-3603 R12: the open In review tab of a card reads that team with status=IN_REVIEW and teamUid. Mock data. */

jest.mock('@/components/page/team-news/TeamNewsCountChip', () => ({ TeamNewsCountChip: () => null }));
jest.mock('@/components/page/jobs/TeamGroupCard/hooks/useGetFocusTags', () => ({ useGetFocusTags: () => [] }));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow', () => ({
  ReferRoleRow: ({ role }: { role: { uid: string } }) => <li data-testid="row">{role.uid}</li>,
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => null }));
const mockUseReview = jest.fn();
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({
  useReviewSubmissions: (...args: unknown[]) => mockUseReview(...args),
}));

import { TeamGroupCard } from '@/components/page/jobs/TeamGroupCard';
import type { IJobTeamGroup } from '@/types/jobs.types';

const group: IJobTeamGroup = {
  team: { uid: 'team-a', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [] },
  totalRoles: 1,
  roles: [
    {
      uid: 'public',
      roleTitle: 'public',
      roleCategory: null,
      seniority: null,
      location: [],
      workMode: null,
      applyUrl: null,
      lastUpdated: '2026-05-01T00:00:00.000Z',
      postedDate: null,
      detectionDate: null,
    },
  ],
};
const groupWithReview: IJobTeamGroup = {
  ...group,
  roles: [
    ...group.roles,
    {
      ...group.roles[0],
      uid: 'pending',
      roleTitle: 'pending',
      listing: {
        status: 'IN_REVIEW',
        submissionUid: 'pending',
        jobOpeningUid: null,
        canEdit: false,
        canDecide: false,
        canApprove: false,
        canResubmit: false,
        canSetInactive: false,
      },
    },
  ],
};
const serverRow = (uid: string) => ({
  uid,
  submissionUid: uid,
  jobOpeningUid: null,
  teamUid: 'team-a',
  teamName: 'Acme',
  status: 'IN_REVIEW',
  title: uid,
  roleCategory: 'Engineering',
  seniority: null,
  workMode: null,
  location: [],
  descriptionHtml: '<p>x</p>',
  isManual: true,
});

beforeEach(() => {
  mockUseReview.mockReset();
  mockUseReview.mockImplementation((_loggedIn: boolean, { enabled }: { enabled: boolean }) =>
    enabled
      ? { data: [serverRow('srv-1'), serverRow('srv-2')], isSuccess: true, count: 140 }
      : { data: [], isSuccess: false, count: undefined },
  );
});

describe('TeamGroupCard scoped In review read', () => {
  it('asks nothing until the In review tab opens, then asks for this team only', async () => {
    render(<TeamGroupCard group={groupWithReview} onRoleClick={jest.fn()} canReview />);

    expect(mockUseReview).toHaveBeenLastCalledWith(true, { teamUid: 'team-a', enabled: false });

    await userEvent.click(screen.getByRole('tab', { name: /In review/ }));

    expect(mockUseReview).toHaveBeenLastCalledWith(true, { teamUid: 'team-a', enabled: true });
    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['srv-1', 'srv-2']);
    // The API total, not the rows on this page.
    expect(within(screen.getByRole('tab', { name: /In review/ })).getByText('140')).toBeInTheDocument();
  });

  /* LAB-3603 QA: the board's In review queue passes rows it already filtered. The store has no user here, so
     `canReview` alone keeps the rows. */
  it('shows the passed rows with no tabs and no team read in the board queue', () => {
    render(<TeamGroupCard group={group} onRoleClick={jest.fn()} canReview showReviewTabs={false} />);

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('row').map((row) => row.textContent)).toEqual(['public']);
    expect(mockUseReview).toHaveBeenLastCalledWith(true, { teamUid: 'team-a', enabled: false });
  });

  it('never asks for a viewer who cannot review the team', () => {
    render(<TeamGroupCard group={group} onRoleClick={jest.fn()} />);
    expect(mockUseReview).toHaveBeenLastCalledWith(false, { teamUid: 'team-a', enabled: false });
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });
});
