import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';
jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({ MembersMobileFilters: () => null }));
jest.mock('@/components/page/members/member-grid-view', () => () => null);
jest.mock('@/components/page/members/member-list-view', () => () => null);
jest.mock('@/components/core/empty-result', () => () => null);
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/components/page/members/MembersQuickFilters', () => ({ MembersQuickFilters: () => null }));
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({ useInfiniteMembersList: () => ({ data: [] }) }));

// LAB-3398 R6: a Members search with no results offers "Invite them." to a signed-in viewer.

describe('MembersInvitePrompt (LAB-3398)', () => {
  it.each(['search', 'searchBy'])('links to Settings → Invite after a signed-in search via %s', (key) => {
    render(<MemberInfiniteList searchParams={{ [key]: 'nobody' }} isUserLoggedIn members={[]} totalItems={0} />);

    expect(screen.getByTestId('members-invite-prompt')).toHaveTextContent(
      'Can’t find them? They may not be on LabOS yet. Invite them.',
    );
    expect(screen.getByRole('link', { name: 'Invite them.' })).toHaveAttribute('href', '/settings/invite');
  });

  it.each([
    ['before a search', '', true, []],
    ['for a blank search', '   ', true, []],
    ['when results exist', 'mira', true, [{ id: 'mira' }]],
    ['for a signed-out visitor', 'nobody', false, []],
  ])('is absent %s', (_label, search, isUserLoggedIn, members) => {
    render(<MemberInfiniteList searchParams={{ search }} isUserLoggedIn={isUserLoggedIn} members={members} />);
    expect(screen.queryByRole('link', { name: 'Invite them.' })).not.toBeInTheDocument();
  });
});
