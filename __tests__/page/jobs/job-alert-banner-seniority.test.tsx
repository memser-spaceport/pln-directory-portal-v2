import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

let mockSaved: string[] = [];
jest.mock('@/services/job-alerts/hooks/useJobAlerts', () => ({
  useJobAlerts: () => ({ data: { items: [{ uid: 'a1', filterState: mockState(mockSaved) }] } }),
}));
jest.mock('@/analytics/jobs.analytics', () => {
  const analytics = new Proxy({}, { get: () => () => undefined });
  return { useJobsAnalytics: () => analytics };
});
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));

import { JobAlertBanner } from '@/components/page/jobs/JobAlertBanner';
import { jobAlertFilterStateFromURL } from '@/utils/job-alerts.utils';

function mockState(seniority: string[]) {
  return { roleCategory: [], seniority, focus: [], location: [], workMode: [] };
}

const DIFFERS = 'These filters differ from your job alert.';
const show = (saved: string, inAddress: string) => {
  mockSaved = [saved];
  const filterState = jobAlertFilterStateFromURL(new URLSearchParams({ seniority: inAddress }));
  render(<JobAlertBanner filterState={filterState} resultCount={3} isLoggedIn />);
};

/* LAB-3838: an older API gives an alert as it was saved ("Senior"), the new one gives the value of the board. */
describe('the job alert banner and the two forms of a seniority', () => {
  it.each([
    ['Senior (L4)', 'Senior'],
    ['Senior', 'Senior (L4)'],
    ['Senior', 'Senior'],
    ['Senior (L4)', 'Senior (L4)'],
  ])('does not show with the alert %s and the address %s', (saved, inAddress) => {
    show(saved, inAddress);
    expect(screen.queryByText(DIFFERS)).not.toBeInTheDocument();
  });

  it('shows for another seniority', () => {
    show('Senior (L4)', 'Lead');
    expect(screen.getByText(DIFFERS)).toBeInTheDocument();
  });
});
