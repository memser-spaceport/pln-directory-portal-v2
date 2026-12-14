import { applyPill } from '@/components/page/DirectoryCollections/utils/applyPill';
import { getActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';
import { countTeamsFilters } from '@/components/page/teams/TeamsQuickFilters/utils/countTeamsFilters';
import { toCollectionEntry } from '@/components/page/teams/TeamsQuickFilters/utils/toCollectionEntry';
import { toTeamsSearchQuery } from '@/components/page/teams/TeamsQuickFilters/utils/toTeamsSearchQuery';
import { PILL_OWNED_PARAMS, PILL_PARAMS, SET_PILL_PARAMS } from '@/components/page/teams/TeamsQuickFilters/constants';

const active = (query: string) =>
  getActivePill({
    params: new URLSearchParams(query),
    pillParamsByKey: PILL_PARAMS,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
  });

describe('teams quick filters: pill → params', () => {
  it('maps each pill onto the existing teams list params', () => {
    expect(PILL_PARAMS).toEqual({
      startups: { fundingStage: 'Pre-seed|Seed|Series A|Series B|Series C|Series D|Series E' },
      funds: { isFund: 'true' },
      research: { tags: 'DeSci|Frontier Tech|BCI' },
      recent: { isRecent: 'true' },
    });
  });

  it('clears the params of the other pills and keeps search, sort, the tab and the other rail filters', () => {
    const params = new URLSearchParams(
      'fundingStage=Seed&tags=AI&isRecent=true&investmentFocus=AI&minTypicalCheckSize=10&maxTypicalCheckSize=20&searchBy=lab&membershipSources=Direct&sort=Name,desc&followingOnly=true',
    );

    const next = applyPill({ params, pillParams: PILL_PARAMS.funds, ownedParams: PILL_OWNED_PARAMS });

    expect(Object.fromEntries(next)).toEqual({
      searchBy: 'lab',
      membershipSources: 'Direct',
      sort: 'Name,desc',
      followingOnly: 'true',
      isFund: 'true',
    });
  });

  it('sends the pill params to teams-search pipe-joined, as the teams list does', () => {
    expect(decodeURIComponent(toTeamsSearchQuery(PILL_PARAMS.research))).toBe('tags=DeSci|Frontier Tech|BCI');
    expect(toTeamsSearchQuery(PILL_PARAMS.recent)).toBe('isRecent=true');
  });
});

describe('teams quick filters: active pill', () => {
  it.each([
    ['', 'all'],
    ['searchBy=lab&membershipSources=Direct&sort=Name,desc&followingOnly=true', 'all'],
    ['isFund=false', 'all'],
    ['isFund=true', 'funds'],
    ['isFund=true&searchBy=lab', 'funds'],
    ['isRecent=true', 'recent'],
    ['tags=DeSci|Frontier Tech|BCI', 'research'],
    ['tags=BCI|DeSci|Frontier Tech', 'research'],
    ['fundingStage=Series E|Seed|Pre-seed|Series A|Series B|Series C|Series D', 'startups'],
  ])('%s → %s', (query, expected) => {
    expect(active(query)).toBe(expected);
  });

  it.each([
    ['a subset of the research tags', 'tags=DeSci'],
    ['research tags plus another tag', 'tags=DeSci|Frontier Tech|BCI|AI'],
    ['a stage that is not founder-led', 'fundingStage=Fund'],
    ['two pills at once', 'isFund=true&isRecent=true'],
    ['funds refined by a check size', 'isFund=true&minTypicalCheckSize=10'],
  ])('is none for %s', (_label, query) => {
    expect(active(query)).toBeNull();
  });
});

describe('countTeamsFilters', () => {
  it('counts tracked filters, not sort, page, the Following tab, a false toggle or unrelated params', () => {
    const params = new URLSearchParams(
      'tags=AI&isFund=true&searchBy=lab&isRecent=true&sort=Name,desc&page=2&followingOnly=true&officeHoursOnly=false&viewType=list&utm_source=x',
    );

    expect(countTeamsFilters(params)).toBe(4);
  });
});

describe('toCollectionEntry', () => {
  it('links the team, uses its logo and its first two industry tags', () => {
    expect(
      toCollectionEntry({
        uid: 't1',
        name: 'Spark',
        logo: { url: 'https://x/logo.png' },
        industryTags: [{ title: 'AI' }, { title: 'DeSci' }, { title: 'BCI' }],
      }),
    ).toEqual({
      id: 't1',
      href: '/teams/t1',
      name: 'Spark',
      image: 'https://x/logo.png',
      subline: 'AI · DeSci',
      isSquare: true,
    });
  });

  it('falls back to the default team logo and an empty subline', () => {
    const entry = toCollectionEntry({ uid: 't2', name: 'Bare', logo: null });

    expect(entry.image).toBe('/icons/team-default-profile.svg');
    expect(entry.subline).toBe('');
  });
});
