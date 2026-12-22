/** LAB-3731: where "Profiles you might like" sits on the member profile, and that it opens the right rail. */
import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

const mockGetMember = jest.fn();
jest.mock('@/services/members.service', () => ({ getMember: (...args: unknown[]) => mockGetMember(...args) }));

function mockMarker(id: string) {
  return <div data-testid={id} />;
}
function mockNothing() {
  return null;
}
function mockPassthrough({ children }: any) {
  return <>{children}</>;
}
/* The edit lock is real: opening this stub's editor claims it, as every section's edit form does. */
function MockEditForm() {
  jest.requireActual('@/components/common/profile/SectionEditLock').useSectionEditClaim(false, false);
  return null;
}
function MockOfficeHours() {
  const [open, setOpen] = jest.requireActual('react').useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Edit office hours
      </button>
      {open && <MockEditForm />}
    </>
  );
}
jest.mock('@/components/page/member-details/ProfileDetails', () => ({ ProfileDetails: () => mockMarker('profile') }));
jest.mock('@/components/common/profile/UnsavedEdits', () => ({ UnsavedEditsPageGuard: mockPassthrough }));
jest.mock('@/components/page/member-details/member-irl-contributions', () => mockNothing);
jest.mock('@/components/page/member-details/ContactDetails', () => ({ ContactDetails: mockNothing }));
jest.mock('@/components/page/member-details/JobSearchStatusDetails', () => ({ JobSearchStatusDetails: mockNothing }));
jest.mock('@/components/page/member-details/ExperienceDetails', () => ({ ExperienceDetails: mockNothing }));
jest.mock('@/components/page/member-details/ContributionsDetails', () => ({ ContributionsDetails: mockNothing }));
jest.mock('@/components/page/member-details/RepositoriesDetails', () => ({
  RepositoriesDetails: () => mockMarker('repositories'),
}));
jest.mock('@/components/page/member-details/OneClickVerification', () => ({ OneClickVerification: mockNothing }));
jest.mock('@/components/page/member-details/TeamsDetails', () => ({ TeamsDetails: mockNothing }));
jest.mock('@/components/page/member-details/OfficeHoursDetails', () => ({
  OfficeHoursDetails: () => <MockOfficeHours />,
}));
jest.mock('@/components/page/member-details/InvestorProfileDetails', () => ({ InvestorProfileDetails: mockNothing }));
jest.mock('@/components/page/member-details/BookWithOther', () => ({ BookWithOther: () => mockMarker('book') }));
jest.mock('@/components/page/member-details/AccountCreatedView', () => ({ AccountCreatedView: mockNothing }));
jest.mock('@/components/page/member-details/MemberCvSection/MemberCvSection', () => ({ MemberCvSection: mockNothing }));
jest.mock('@/components/page/member-details/ForumActivity', () => ({ ForumActivity: mockNothing }));
jest.mock('@/components/page/member-details/MemberEventsSection', () => ({
  MemberEventsSection: mockNothing,
  OwnerMemberEventsSection: mockNothing,
  useMemberProfileEvents: () => ({ placement: 'low' }),
}));
jest.mock('@/components/page/member-details/TeamNewsDetails', () => ({ TeamNewsDetails: () => mockMarker('news') }));
let mockShowTeamNews = false;
jest.mock('@/components/page/member-details/TeamNewsDetails/hooks/useMemberTeamNewsCard', () => ({
  useMemberTeamNewsCard: () => ({ visible: mockShowTeamNews }),
}));
jest.mock('@/components/page/member-details/RelationshipDetails', () => ({
  RelationshipDetails: () => mockMarker('relationship'),
}));
jest.mock('@/components/page/member-details/hooks', () => ({ useJobEmailProfileLinkEventCapture: () => undefined }));
jest.mock('@/components/ui/BackButton', () => ({ BackButton: mockNothing }));
jest.mock('@/app/members/[id]/loading', () => mockNothing);
jest.mock('@/app/actions/members.actions', () => ({ getMemberListForQuery: jest.fn() }));
jest.mock('@/services/members/hooks/useGetMemberInvestorSettings', () => ({
  useGetMemberInvestorSettings: () => ({ data: undefined }),
}));
let mockAffinity = false;
jest.mock('@/services/access-control/hooks/useAffinityAccess', () => ({
  useAffinityAccess: () => ({ hasAccess: mockAffinity }),
}));
jest.mock('@/services/affinity/hooks/useAffinityMember', () => ({
  useAffinityMember: () => ({ data: null, isLoading: false }),
}));
let mockIsBelow = false;
jest.mock('@/hooks/useIsBelowTabletLandscape', () => ({ useIsBelowTabletLandscape: () => mockIsBelow }));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));

import MemberDetailsPage from '@/components/page/member-details/MemberDetailsPage';
import { useCurrentUserStore } from '@/services/auth/store';

const MEMBER = {
  data: {
    formattedData: { id: 'member-1', name: 'Ana Lima', eventGuests: [], rbac: { status: 'APPROVED', policies: [] } },
  },
};
const SUGGESTED = ['x', 'y', 'z'].map((uid) => ({ uid, name: `Name ${uid}`, image: null, subtitle: 'CTO · Acme' }));

async function renderPage(suggestedMembers?: typeof SUGGESTED) {
  const { container } = render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemberDetailsPage memberId="member-1" suggestedMembers={suggestedMembers} />
    </QueryClientProvider>,
  );
  await screen.findByTestId('profile');
  return {
    layout: container.querySelector('.container') as HTMLElement,
    column: container.querySelector('.memberDetail__container') as HTMLElement,
    rail: container.querySelector('.desktopOnly') as HTMLElement | null,
  };
}
const hrefs = (root: HTMLElement) =>
  within(root)
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'));
const CARD = { name: 'Profiles you might like' };

beforeEach(() => {
  mockShowTeamNews = false;
  mockAffinity = false;
  mockIsBelow = false;
  mockGetMember.mockResolvedValue(MEMBER);
  useCurrentUserStore.setState({ currentUser: null });
});

it.each([
  ['wide', false],
  ['narrow', true],
])('signed out: opens the rail and draws both copies whatever the width hook says (%s)', async (_width, isBelow) => {
  mockIsBelow = isBelow;
  const { layout, column, rail } = await renderPage(SUGGESTED);

  expect(layout).not.toHaveClass('singleColumn');
  // Lets the main column shrink, or its left side is cut off below 1304px.
  expect(layout).toHaveClass('withSuggestions');
  expect(hrefs(rail!)).toEqual(['/members/x', '/members/y', '/members/z']);
  expect(hrefs(column)).toEqual(['/members/x', '/members/y', '/members/z']);
});

it('the phone copy is the last block of the column, after Repositories, in the wrapper CSS hides on desktop', async () => {
  const { column } = await renderPage(SUGGESTED);

  const last = column.lastElementChild as HTMLElement;
  expect(last).toHaveClass('suggestionsMobile');
  expect(within(last).getByRole('region', CARD)).toBeInTheDocument();
  expect(last.previousElementSibling).toContainElement(screen.getByTestId('repositories'));
});

it('in the rail it comes after Relationship and team news, and before Book with other', async () => {
  mockShowTeamNews = true;
  mockAffinity = true;
  useCurrentUserStore.setState({ currentUser: { uid: 'viewer', rbac: { status: 'APPROVED' } } as never });

  const { rail } = await renderPage(SUGGESTED);

  const order = Array.from(rail!.querySelectorAll('[data-testid], section')).map(
    (el) => el.getAttribute('data-testid') ?? el.getAttribute('aria-label'),
  );
  expect(order).toEqual(['relationship', 'news', 'Profiles you might like', 'book']);
});

it.each([
  ['an empty list', []],
  ['no list', undefined],
])('%s: no card, no rail, the single column as before', async (_case, items) => {
  const { layout, rail } = await renderPage(items);

  expect(screen.queryByRole('region', CARD)).not.toBeInTheDocument();
  expect(rail).toBeNull();
  expect(layout).toHaveClass('singleColumn');
  expect(layout).not.toHaveClass('withSuggestions');
  expect(document.querySelector('.suggestionsMobile')).toBeNull();
});

it('steps back with the other sections while one is being edited', async () => {
  const { column } = await renderPage(SUGGESTED);
  const phoneCopy = column.querySelector('.suggestionsMobile');
  expect(phoneCopy).not.toHaveClass('muted');

  fireEvent.click(screen.getByRole('button', { name: 'Edit office hours' }));

  expect(phoneCopy).toHaveClass('muted');
  expect(phoneCopy).toHaveAttribute('aria-disabled', 'true');
});
