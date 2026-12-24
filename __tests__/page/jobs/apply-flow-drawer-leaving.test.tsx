import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/*
 * LAB-3673: the real flow drawer in the real shared Drawer. Closed, it plays the Drawer's exit under the overlay that
 * still catches clicks, takes no press (a double click on "Back to roles" closes once), and then reports the exit.
 */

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
import type { IJobRole, IJobTeam } from '@/types/jobs.types';

const PL = { uid: 'cldvnyxaf01ynu21k62uopjvg', name: 'Protocol Labs' } as unknown as IJobTeam;
const role = { uid: 'r1', roleTitle: 'Protocol Engineer' } as unknown as IJobRole;

const onClose = jest.fn();
const onExitComplete = jest.fn();
const onStepChange = jest.fn();

function Host() {
  const [open, setOpen] = React.useState(true);
  return (
    <JobApplyFlowDrawer
      open={open}
      onClose={() => {
        onClose();
        setOpen(false);
      }}
      onExitComplete={onExitComplete}
      target={{ role, teamId: PL.uid, teamName: PL.name, team: PL }}
      at="review"
      onStepChange={onStepChange}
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
    />
  );
}

const wait = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
const overlay = () => document.querySelector('[data-dialog-layer]');
const panel = () => overlay()?.lastElementChild ?? null;

// As in the event drawer's motion suite: a WAAPI stub on divs only, so framer runs the exit on its own clock.
const ownAnimate = Object.getOwnPropertyDescriptor(HTMLDivElement.prototype, 'animate');
beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(HTMLDivElement.prototype, 'animate', { value: jest.fn(), configurable: true, writable: true });
});
afterEach(() => {
  if (ownAnimate) Object.defineProperty(HTMLDivElement.prototype, 'animate', ownAnimate);
  else delete (HTMLDivElement.prototype as Partial<HTMLDivElement>).animate;
});

it('plays the exit under the overlay, takes no second press, then reports it has gone', async () => {
  render(<Host />);
  // The entrance has played.
  await wait(500);
  const back = screen.getByRole('button', { name: 'Back to roles' });
  expect(panel()).not.toHaveAttribute('inert');

  // A double click: the second press lands on the leaving drawer.
  fireEvent.click(back);
  fireEvent.click(back);
  await act(async () => {});
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(overlay()).not.toBeNull();
  expect(panel()).toHaveAttribute('inert');
  expect(onExitComplete).not.toHaveBeenCalled();

  // Rail and Escape are as dead as Back while it leaves.
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onStepChange).not.toHaveBeenCalled();

  await wait(500);
  expect(overlay()).toBeNull();
  expect(onExitComplete).toHaveBeenCalledTimes(1);
});
