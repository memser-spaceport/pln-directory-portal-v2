import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockNewsChip = jest.fn();
jest.mock('@/components/page/team-news/TeamNewsCountChip', () => ({
  TeamNewsCountChip: (props: { teamUid: string }) => {
    mockNewsChip(props);
    return <span data-testid="news-chip" />;
  },
}));
jest.mock('@/components/page/jobs/TeamGroupCard/hooks/useGetFocusTags', () => ({ useGetFocusTags: () => [] }));
jest.mock('@/components/page/jobs/TeamGroupCard/component/ReferRoleRow', () => ({
  ReferRoleRow: ({ role }: { role: { uid: string } }) => <li>{role.uid}</li>,
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => null }));

import { TeamGroupCard } from '@/components/page/jobs/TeamGroupCard';
import type { IJobTeamGroup } from '@/types/jobs.types';
import { jobGroupKey } from '@/utils/jobs.utils';

/* LAB-3516: a source board listed as its own group under its host team (MetaMask under ConsenSys). */

const group = (boardGroup: string | null): IJobTeamGroup => ({
  team: {
    uid: 'consensys',
    name: boardGroup ?? 'ConsenSys',
    logoUrl: null,
    focusAreas: [],
    subFocusAreas: [],
    teamType: boardGroup ? 'network' : 'portfolio',
    boardGroup,
  },
  totalRoles: 0,
  roles: [],
});

describe('a board group card', () => {
  beforeEach(() => mockNewsChip.mockClear());

  it('shows the group name without a team-page link or the host team news', () => {
    render(<TeamGroupCard group={group('MetaMask')} onRoleClick={jest.fn()} onOpenTeamNews={jest.fn()} />);

    expect(screen.getByRole('heading', { name: 'MetaMask' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'MetaMask' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('news-chip')).not.toBeInTheDocument();
    expect(screen.getByTestId('team-type-tag')).toHaveTextContent('Network');
  });

  it('keeps the team link and news for the host team card', () => {
    render(<TeamGroupCard group={group(null)} onRoleClick={jest.fn()} onOpenTeamNews={jest.fn()} />);

    expect(screen.getByRole('link', { name: 'ConsenSys' })).toHaveAttribute(
      'href',
      expect.stringContaining('/teams/consensys'),
    );
    expect(screen.getByTestId('news-chip')).toBeInTheDocument();
  });
});

describe('jobGroupKey', () => {
  it('tells a board group apart from its host team', () => {
    expect(jobGroupKey({ uid: 'consensys' })).toBe('consensys');
    expect(jobGroupKey({ uid: 'consensys', boardGroup: null })).toBe('consensys');
    expect(jobGroupKey({ uid: 'consensys', boardGroup: 'MetaMask' })).toBe('consensys:MetaMask');
  });
});
