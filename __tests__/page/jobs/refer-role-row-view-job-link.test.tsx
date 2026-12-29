import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({ onJobClicked: jest.fn(), onJobReferClicked: jest.fn() }),
}));

jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu', () => ({
  ReferMenu: () => <div data-testid="refer-menu" />,
}));
jest.mock('@/prototypes/entries/job-board/components/ReferModal/ReferModal', () => ({
  ReferModal: () => null,
}));

// The applied map rides a per-row query subscription. The row's contract with
// it is the application record (or null) — it needs the date as well as the
// fact, because once applied the row's clock reports the application instead of
// the posting's age.
const mockUseRoleApplication = jest.fn().mockReturnValue(null);
jest.mock('@/services/jobs/hooks/useJobApplications', () => ({
  useRoleApplication: (...args: unknown[]) => mockUseRoleApplication(...args),
}));

const APPLICATION = { uid: 'app-1', jobUid: 'role-1', appliedAt: '2026-05-01T00:00:00.000Z' };

import { ReferRoleRow, type RowApplyProps } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow';
import type { IJobRole } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';

const role = (applyUrl: string | null): IJobRole => ({
  uid: 'role-1',
  roleTitle: 'Community Manager',
  roleCategory: 'GTM/Marketing',
  seniority: null,
  location: [],
  workMode: null,
  applyUrl,
  lastUpdated: '2026-05-01T00:00:00.000Z',
  postedDate: '2026-05-01T00:00:00.000Z',
  detectionDate: null,
});

const MEMBER = { uid: 'm1', name: 'Polina', email: 'p@example.com' } as unknown as IUserInfo;

const TEAM = {
  uid: 'team-1',
  name: 'Acme',
  logoUrl: null,
  focusAreas: [],
  subFocusAreas: [],
  jobReferEmail: null,
};

const renderRow = (applyUrl: string | null, apply?: RowApplyProps) =>
  render(
    <ReferRoleRow
      role={role(applyUrl)}
      teamId="team-1"
      teamName="Acme"
      team={TEAM}
      currentUser={MEMBER}
      source="job-board"
      apply={apply}
    />,
  );

/* LAB-3481: View job that leaves the page (the Home feed) is a real link with the static chevron. View job that opens
   the drawer on this page (the board) stays a button with no chevron. */
describe('View job', () => {
  const onViewJob = jest.fn();
  beforeEach(() => onViewJob.mockClear());

  it('is a new-tab link to the job page when it leaves the page, and records every click', () => {
    renderRow(null, { onApply: jest.fn(), memberUid: 'm1', onViewJob, viewJobLeavesPage: true });
    expect(screen.queryByRole('button', { name: 'View job' })).not.toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'View job' });
    expect(link).toHaveAttribute('href', '/jobs/openings/role-1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('[data-arrow-morph]')).toBeInTheDocument();

    // The browser follows the link: no preventDefault, for a plain click or a modifier click.
    expect(fireEvent.click(link)).toBe(true);
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(onViewJob).toHaveBeenCalledTimes(2);
    expect(onViewJob).toHaveBeenCalledWith(
      expect.objectContaining({ role: expect.objectContaining({ uid: 'role-1' }) }),
    );
  });

  it('makes the title a new-tab link too, which records a plain click only, as before', () => {
    renderRow(null, { onApply: jest.fn(), memberUid: 'm1', onViewJob, viewJobLeavesPage: true });
    const title = screen.getByRole('link', { name: 'Community Manager' });
    expect(title).toHaveAttribute('target', '_blank');
    expect(fireEvent.click(title)).toBe(true);
    expect(fireEvent.click(title, { ctrlKey: true })).toBe(true);
    expect(onViewJob).toHaveBeenCalledTimes(1);
  });

  it('stays a button with no chevron when it opens the drawer on this page', () => {
    renderRow(null, { onApply: jest.fn(), memberUid: 'm1', onViewJob });
    expect(screen.queryByRole('link', { name: 'View job' })).not.toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'View job' });
    expect(button.querySelector('[data-arrow-morph]')).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(onViewJob).toHaveBeenCalledTimes(1);

    // The title keeps the in-place reading: a plain click opens the drawer, a modifier click follows the href.
    const title = screen.getByRole('link', { name: 'Community Manager' });
    expect(title).not.toHaveAttribute('target');
    expect(fireEvent.click(title)).toBe(false);
    expect(fireEvent.click(title, { shiftKey: true })).toBe(true);
    expect(onViewJob).toHaveBeenCalledTimes(2);
  });
});
