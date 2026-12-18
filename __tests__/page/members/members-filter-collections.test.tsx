import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { MembersFilter } from '@/components/page/members/MembersFilter';
import { dropUnofferedFilters } from '@/components/page/members/utils/dropUnofferedFilters';
import { getMembersFilterScope } from '@/components/page/members/utils/getMembersFilterScope';

let mockFocusAreas: { value: string; label: string; count: number }[] = [];
let mockHasAffinityAccess = true;

jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => ({ canViewDemand: true }),
}));
jest.mock('@/services/access-control/hooks/useAffinityAccess', () => ({
  useAffinityAccess: () => ({ hasAccess: mockHasAffinityAccess }),
}));
jest.mock('@/services/members/hooks/useGetTopics', () => ({ useGetTopics: () => ({ data: [] }) }));
jest.mock('@/services/members/hooks/useGetRoles', () => ({ useGetRoles: () => ({ data: [] }) }));
jest.mock('@/services/members/hooks/useGetInvestorTypes', () => ({
  useGetInvestorTypes: () => ({ data: [{ value: 'ANGEL', label: 'Angel', count: 2 }] }),
}));
jest.mock('@/services/members/hooks/useGetResearchFocusAreas', () => ({
  useGetResearchFocusAreas: () => ({ data: mockFocusAreas }),
}));
jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));

const USER = {} as never;

const renderRail = (query: string) => {
  act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
  return render(<MembersFilter filterValues={undefined} userInfo={USER} isUserLoggedIn searchParams={{}} />);
};

const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0;

describe('Members rail by collection (LAB-3630)', () => {
  beforeEach(() => {
    mockFocusAreas = [{ value: 'Digital Human Rights', label: 'Digital Human Rights', count: 3 }];
    mockHasAffinityAccess = true;
  });

  it('All offers every filter and names no collection', () => {
    renderRail('');
    ['Office Hours', 'Topics', 'Roles', 'Portfolio', 'Investors', 'Show all Investors'].forEach((text) =>
      expect(has(text)).toBe(true),
    );
    expect(has('Team focus area')).toBe(false);
    expect(has(/^Filters for/)).toBe(false);
  });

  it('Founders offers Topics, Office Hours and PortCo founders only', () => {
    renderRail('collection=founders');
    expect(screen.getByText(/Filters for/)).toHaveTextContent('Filters for Founders');
    ['Topics', 'Office Hours', 'Show PortCo founders'].forEach((text) => expect(has(text)).toBe(true));
    ['Roles', 'Investors', 'Show all Investors', 'Investment Focus', 'Typical Check Size', 'Team focus area'].forEach(
      (text) => expect(has(text)).toBe(false),
    );
  });

  it('Founders hides PortCo founders from a viewer without access to it', () => {
    mockHasAffinityAccess = false;
    renderRail('collection=founders');
    expect(has('Show PortCo founders')).toBe(false);
  });

  it('Investors offers Investment Focus, Investor type and Typical Check Size, without Show all Investors', () => {
    renderRail('collection=investors');
    expect(screen.getByText(/Filters for/)).toHaveTextContent('Filters for Investors');
    ['Investment Focus', 'Investor type', 'Typical Check Size'].forEach((text) => expect(has(text)).toBe(true));
    ['Show all Investors', 'Topics', 'Roles', 'Office Hours', 'Portfolio'].forEach((text) =>
      expect(has(text)).toBe(false),
    );
  });

  it('Researchers offers Team focus area and Topics, and no funding or investor filters', () => {
    renderRail('collection=researchers');
    expect(screen.getByText(/Filters for/)).toHaveTextContent('Filters for Researchers');
    ['Team focus area', 'Digital Human Rights', 'Topics'].forEach((text) => expect(has(text)).toBe(true));
    [
      'Investors',
      'Investment Focus',
      'Investor type',
      'Typical Check Size',
      'Roles',
      'Portfolio',
      'Office Hours',
    ].forEach((text) => expect(has(text)).toBe(false));
  });

  it.each([
    ['', ['Office Hours', 'Topics', 'Roles', 'Portfolio', 'Investors']],
    ['collection=founders', ['Topics', 'Office Hours', 'Portfolio']],
    ['collection=investors', ['Investment Focus', 'Investor type', 'Typical Check Size']],
    ['collection=researchers', ['Team focus area', 'Topics']],
  ])('orders the sections for %p', (query, titles) => {
    const { container } = renderRail(query);
    const text = container.textContent ?? '';
    const positions = titles.map((title) => text.indexOf(title));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('keeps a selected Team focus area shown when no area has results left, so it can be cleared', () => {
    mockFocusAreas = [];
    renderRail('collection=researchers&researchFocusAreas=Digital+Human+Rights');
    expect(has('Team focus area')).toBe(true);
    expect(has('Digital Human Rights')).toBe(true);
  });

  it('Researchers leaves Team focus area out when no area has results for the viewer', () => {
    mockFocusAreas = [];
    renderRail('collection=researchers');
    expect(has('Team focus area')).toBe(false);
    expect(has('Topics')).toBe(true);
  });

  it('New this month and an old plStaff link get the full rail', () => {
    expect(getMembersFilterScope(new URLSearchParams('isRecent=true'))).toBe('all');
    expect(getMembersFilterScope(new URLSearchParams('collection=plStaff'))).toBe('all');
  });
});

describe('dropUnofferedFilters', () => {
  const drop = (query: string) => dropUnofferedFilters(new URLSearchParams(query)).toString();

  it('keeps what the collection offers, search and sort', () => {
    expect(drop('collection=founders&topics=AI&hasOfficeHours=true&isPortCoFounder=true&search=x&sort=a')).toBe(
      'collection=founders&topics=AI&hasOfficeHours=true&isPortCoFounder=true&search=x&sort=a',
    );
  });

  it('drops the Founders filters when Investors is chosen', () => {
    expect(drop('collection=investors&topics=AI&hasOfficeHours=true&isPortCoFounder=true&investorType=ANGEL')).toBe(
      'collection=investors&investorType=ANGEL',
    );
  });

  it('keeps Topics but drops Office Hours and PortCo for Researchers', () => {
    expect(drop('collection=researchers&topics=AI&hasOfficeHours=true&isPortCoFounder=true')).toBe(
      'collection=researchers&topics=AI',
    );
  });

  it('drops the Team focus area outside Researchers', () => {
    expect(drop('topics=AI&researchFocusAreas=Digital+Human+Rights')).toBe('topics=AI');
  });
});
