import { render, screen } from '@testing-library/react';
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

import { ReferRoleRow } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow';
import type { IJobRole } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';

const MEMBER = { uid: 'm1', name: 'Polina', email: 'p@example.com' } as unknown as IUserInfo;

const role = (overrides: Partial<IJobRole> = {}): IJobRole => ({
  uid: 'role-1',
  roleTitle: 'Protocol Engineer',
  roleCategory: 'Engineering',
  seniority: 'Senior (L4)',
  location: ['Berlin'],
  workMode: 'remote',
  applyUrl: null,
  lastUpdated: '2026-05-01T00:00:00.000Z',
  postedDate: '2026-05-01T00:00:00.000Z',
  detectionDate: null,
  ...overrides,
});

const renderRow = (overrides: Partial<IJobRole> = {}) =>
  render(
    <ReferRoleRow role={role(overrides)} teamId="team-1" teamName="Acme" currentUser={MEMBER} source="job-board" />,
  );

describe('ReferRoleRow meta line', () => {
  it('shows pay after the location', () => {
    renderRow({ pay: { min: 180000, max: 220000, currency: 'USD', period: 'year' } });

    expect(screen.getByText('Senior · Engineering · Berlin · $180K – $220K / year')).toBeInTheDocument();
  });

  it('shows no pay part when the role has no pay', () => {
    renderRow({ pay: null });

    expect(screen.getByText('Senior · Engineering · Berlin')).toBeInTheDocument();
  });

  it('skips an Unknown seniority', () => {
    renderRow({ seniority: 'Unknown' });

    expect(screen.getByText('Engineering · Berlin')).toBeInTheDocument();
    expect(screen.queryByText(/Unknown/)).not.toBeInTheDocument();
  });

  it('leaves no empty separator without a location', () => {
    renderRow({ location: [], pay: { min: 45, max: 60, currency: 'USD', period: 'hour' } });

    expect(screen.getByText('Senior · Engineering · $45 – $60 / hour')).toBeInTheDocument();
  });

  it('shows no clock when the role has neither a posted nor a first-detected date', () => {
    renderRow({ postedDate: null, detectionDate: null });

    expect(screen.queryByText(/ago|today/)).not.toBeInTheDocument();
  });
});
