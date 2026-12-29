import { countMembersFilters } from '@/components/page/members/utils/countMembersFilters';
import { applyPill } from '@/components/page/members/MembersQuickFilters/utils/applyPill';
import { getActivePill } from '@/components/page/members/MembersQuickFilters/utils/getActivePill';
import { getPillParams } from '@/components/page/members/MembersQuickFilters/utils/getPillParams';
import { getHiddenPills } from '@/components/page/members/MembersQuickFilters/utils/getHiddenPills';
import { toMembersSearchQuery } from '@/components/page/members/MembersQuickFilters/utils/toMembersSearchQuery';

const pillParamsByKey = getPillParams();

const active = (query: string) => getActivePill({ params: new URLSearchParams(query), pillParamsByKey });

describe('members quick filters: pill → params', () => {
  it('maps each pill onto its collection, and New this month onto isRecent', () => {
    expect(pillParamsByKey).toEqual({
      founders: { collection: 'founders' },
      investors: { collection: 'investors' },
      researchers: { collection: 'researchers' },
      recent: { isRecent: 'true' },
    });
  });

  it('clears the params of the other pills and keeps search, sort and the other rail filters', () => {
    const params = new URLSearchParams(
      'roles=Founder&isRecent=true&investorType=FUND&minTypicalCheckSize=10&investmentFocus=AI&search=mira&topics=AI&sort=Name,desc',
    );

    const next = applyPill({ params, pillParams: pillParamsByKey.investors! });

    expect(Object.fromEntries(next)).toEqual({
      search: 'mira',
      topics: 'AI',
      sort: 'Name,desc',
      collection: 'investors',
    });
    expect(params.get('roles')).toBe('Founder');
  });

  it('clears every pill param for All', () => {
    const next = applyPill({
      params: new URLSearchParams('collection=investors&maxTypicalCheckSize=5&search=x'),
      pillParams: {},
    });

    expect(next.toString()).toBe('search=x');
  });

  it('sends a collection as one query param', () => {
    expect(toMembersSearchQuery(pillParamsByKey.founders)).toBe('collection=founders');
    expect(toMembersSearchQuery(pillParamsByKey.recent)).toBe('isRecent=true');
    expect(toMembersSearchQuery(undefined)).toBeUndefined();
  });
});

describe('members-search array encoding', () => {
  // The API's qs parser makes `roles[21]=…` an object, and the filter then matches everyone.
  it('keeps more than 21 roles as repeated keys with no index', () => {
    const roles = Array.from({ length: 25 }, (_, i) => `Role ${i}`);
    const query = toMembersSearchQuery({ roles: roles.join('|') })!;
    const params = new URLSearchParams(query);

    expect(params.getAll('roles')).toEqual(roles);
    expect(query).not.toMatch(/%5B|\[/);
  });
});

describe('countMembersFilters', () => {
  it('counts tracked filters only, not sort, view type, a false toggle or unrelated params', () => {
    const params = new URLSearchParams(
      'roles=Founder&isInvestor=true&search=ada&isRecent=true&sort=Name,desc&viewType=list&isPortCoFounder=false&utm_source=x&searchBy=old&dialog=y',
    );

    expect(countMembersFilters(params)).toBe(4);
  });

  it('counts a collection', () => {
    expect(countMembersFilters(new URLSearchParams('collection=founders'))).toBe(1);
  });
});

describe('members quick filters: active pill', () => {
  it.each([
    ['', 'all'],
    ['search=mira&topics=AI&sort=Name,desc', 'all'],
    ['isInvestor=false', 'all'],
    ['collection=investors', 'investors'],
    ['collection=investors&search=mira', 'investors'],
    ['collection=founders', 'founders'],
    ['collection=researchers', 'researchers'],
    ['isRecent=true', 'recent'],
  ])('%s → %s', (query, expected) => {
    expect(active(query)).toBe(expected);
  });

  it.each([
    ['the rail roles filter', 'roles=Founder'],
    ['the old investor flag on its own', 'isInvestor=true'],
    ['two pills at once', 'collection=investors&isRecent=true'],
    ['the hidden PL Staff collection', 'collection=plStaff'],
    ['an investor detail on its own', 'investorType=FUND'],
    ['investors refined by a detail', 'collection=investors&investorType=FUND'],
  ])('is none for %s', (_label, query) => {
    expect(active(query)).toBeNull();
  });
});

describe('members quick filters: hidden pills', () => {
  const filled = { items: [], total: 12 };

  it.each([
    ['unknown', undefined, true],
    ['0', { items: [], total: 0 }, true],
    ['under 2', { items: [], total: 1 }, true],
    ['2', { items: [], total: 2 }, false],
  ])('New this month with a total %s is hidden: %s', (_label, recent, isHidden) => {
    const hidden = getHiddenPills({ previews: { founders: filled, recent } });

    expect(hidden.includes('recent')).toBe(isHidden);
  });

  it('hides a group whose count is 0 and leaves a loading group shown', () => {
    const hidden = getHiddenPills({
      previews: { founders: { items: [], total: 0 }, researchers: undefined, recent: { items: [], total: 20 } },
    });

    expect(hidden).toEqual(['founders']);
  });

  it('takes no pill for active that is hidden', () => {
    const params = new URLSearchParams('isRecent=true');

    expect(getActivePill({ params, pillParamsByKey, hiddenKeys: ['recent'] })).toBeNull();
    expect(getActivePill({ params, pillParamsByKey })).toBe('recent');
  });
});
