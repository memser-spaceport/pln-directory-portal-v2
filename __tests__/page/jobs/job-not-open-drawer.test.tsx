import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

/* LAB-3694: a job in review opens in the drawer for the people who manage it, but nobody can apply to it yet. */

jest.mock('@/components/common/Drawer', () => ({
  Drawer: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}));

/* The three panes this file is not about. `JobApplicationPane` reaches
   `next/server` through the ReferModal hooks it borrows from `prototypes/`,
   which throws `Request is not defined` under jsdom. */
jest.mock('@/components/page/jobs/JobDetailPane/JobDetailPane', () => ({ JobDetailPane: () => null }));
jest.mock('@/components/page/jobs/JobApplicationPane/JobApplicationPane', () => ({
  JobApplicationPane: () => null,
  COVER_LETTER_MAX_LENGTH: 2000,
}));
jest.mock('@/components/page/jobs/JobProfileDrawer/JobProfileDrawer', () => ({
  JobProfilePane: () => null,
  BackIcon: () => null,
}));

jest.mock('@/services/jobs/hooks/useJobApplications', () => ({
  useSubmitJobApplication: () => ({ mutate: jest.fn(), isPending: false }),
  useRoleApplication: () => null,
}));

jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobApplySubmitted: jest.fn(),
    onJobApplyFailed: jest.fn(),
    onJobDetailOpened: jest.fn(),
    onJobApplyStepViewed: jest.fn(),
    onJobApplyFlowClosed: jest.fn(),
    onJobApplyExternalRedirected: jest.fn(),
  }),
}));

import { JobApplyFlowDrawer } from '@/components/page/jobs/JobApplyFlowDrawer/JobApplyFlowDrawer';
import type { IJobRole, IJobTeam, RoleListing } from '@/types/jobs.types';

const PL = { uid: 'cldvnyxaf01ynu21k62uopjvg', name: 'Protocol Labs' } as unknown as IJobTeam;

const listing = (status: RoleListing['status']): RoleListing => ({
  status,
  submissionUid: 'sub-1',
  jobOpeningUid: status === 'LIVE' ? 'job-1' : null,
  canEdit: true,
  canDecide: true,
  canSetInactive: false,
});

const renderReview = (role: IJobRole) =>
  render(
    <JobApplyFlowDrawer
      open
      onClose={jest.fn()}
      target={{ role, teamId: PL.uid, teamName: PL.name, team: PL }}
      at="review"
      onStepChange={jest.fn()}
      coverLetter=""
      onCoverLetterChange={jest.fn()}
      memberUid="m1"
      member={null}
      isLoggedIn
      pendingApproval={false}
      profileComplete
      applied={false}
      appliedAt={null}
      showOriginalPosting={false}
      applyGoesExternal={false}
      onApply={jest.fn()}
      onSignUp={jest.fn()}
      onSignIn={jest.fn()}
      onProfileSaved={jest.fn()}
      onSubmitted={jest.fn()}
      viewerState="profile-ready"
      source="job-board"
    />,
  );

const role = (status?: RoleListing['status']) =>
  ({
    uid: 'r1',
    roleTitle: 'Protocol Engineer',
    ...(status ? { listing: listing(status) } : {}),
  }) as unknown as IJobRole;

describe('the apply drawer on a job that is not open (LAB-3694)', () => {
  it('has no Apply and no steps for a job in review, and says why', () => {
    renderReview(role('IN_REVIEW'));

    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.queryByText('Your profile')).not.toBeInTheDocument();
    expect(
      screen.getByText('This job is in review. People can apply once a Directory Admin approves it.'),
    ).toBeInTheDocument();
  });

  it('has no Apply for a rejected job', () => {
    renderReview(role('REJECTED'));

    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.getByText('This job is not open for applications.')).toBeInTheDocument();
  });

  it.each([['LIVE' as const], [undefined]])('keeps Apply for an open job (listing %s)', (status) => {
    renderReview(role(status));

    expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
  });
});
