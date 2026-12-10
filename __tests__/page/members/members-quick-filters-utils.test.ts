import { countMembersFilters } from '@/components/page/members/utils/countMembersFilters';
import { applyPill } from '@/components/page/members/MembersQuickFilters/utils/applyPill';
import { getActivePill } from '@/components/page/members/MembersQuickFilters/utils/getActivePill';
import { getPillParams } from '@/components/page/members/MembersQuickFilters/utils/getPillParams';
import { getHiddenPills } from '@/components/page/members/MembersQuickFilters/utils/getHiddenPills';
import { toMembersSearchQuery } from '@/components/page/members/MembersQuickFilters/utils/toMembersSearchQuery';

const FOUNDER_ROLES = ['Founder', 'Co-Founder & CEO'];
const RESEARCH_ROLES = ['Researcher', 'Research Engineer'];
const pillParamsByKey = getPillParams({ founderRoles: FOUNDER_ROLES, researchRoles: RESEARCH_ROLES });

const active = (query: string) => getActivePill({ params: new URLSearchParams(query), pillParamsByKey });

describe('members quick filters: pill → params', () => {
  it('maps each pill onto the existing list params', () => {
    expect(pillParamsByKey).toEqual({
      founders: { roles: 'Founder|Co-Founder & CEO' },
      investors: { isInvestor: 'true' },
      researchers: { roles: 'Researcher|Research Engineer' },
      recent: { isRecent: 'true' },
    });
  });

  it('leaves a role pill without params until its role set has loaded', () => {
    const loading = getPillParams({ founderRoles: undefined, researchRoles: [] });

    expect(loading.founders).toBeUndefined();
    expect(loading.researchers).toBeUndefined();
  });

  it('clears the params of the other pills and keeps search, sort and the other rail filters', () => {
    const params = new URLSearchParams(
      'roles=Founder&isRecent=true&investorType=FUND&minTypicalCheckSize=10&investmentFocus=AI&search=mira&topics=AI&sort=Name,desc',
    );

    const next = applyPill({ params, pillParams: { isInvestor: 'true' } });

    expect(Object.fromEntries(next)).toEqual({ search: 'mira', topics: 'AI', sort: 'Name,desc', isInvestor: 'true' });
    expect(params.get('roles')).toBe('Founder');
  });

  it('clears every pill param for All', () => {
    const next = applyPill({
      params: new URLSearchParams('isInvestor=true&maxTypicalCheckSize=5&search=x'),
      pillParams: {},
    });

    expect(next.toString()).toBe('search=x');
  });

  it('sends roles to members-search as repeated keys, as the list fetchers do', () => {
    expect(decodeURIComponent(toMembersSearchQuery(pillParamsByKey.founders)!)).toBe(
      'roles=Founder&roles=Co-Founder & CEO',
    );
    expect(toMembersSearchQuery(pillParamsByKey.recent)).toBe('isRecent=true');
    expect(toMembersSearchQuery(undefined)).toBeUndefined();
  });
});

describe('members-search array encoding', () => {
  // The API's qs parser makes `roles[21]=…` an object, and the filter then matches everyone.
  it('keeps more than 21 roles as repeated keys with no index', () => {
    const roles = Array.from({ length: 25 }, (_, i) => `Role ${i}`);
    const query = toMembersSearchQuery(getPillParams({ founderRoles: roles, researchRoles: [] }).founders)!;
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
});

describe('members quick filters: active pill', () => {
  it.each([
    ['', 'all'],
    ['search=mira&topics=AI&sort=Name,desc', 'all'],
    ['isInvestor=false', 'all'],
    ['isInvestor=true', 'investors'],
    ['isInvestor=true&search=mira', 'investors'],
    ['isRecent=true', 'recent'],
    ['roles=Founder|Co-Founder %26 CEO', 'founders'],
    ['roles=Co-Founder %26 CEO|Founder', 'founders'],
    ['roles=Researcher|Research Engineer', 'researchers'],
  ])('%s → %s', (query, expected) => {
    expect(active(query)).toBe(expected);
  });

  it.each([
    ['a subset of the founder roles', 'roles=Founder'],
    ['founder roles plus another role', 'roles=Founder|Co-Founder %26 CEO|CTO'],
    ['two pills at once', 'isInvestor=true&isRecent=true'],
    ['an investor detail on its own', 'investorType=FUND'],
    ['investors refined by a detail', 'isInvestor=true&investorType=FUND'],
  ])('is none for %s', (_label, query) => {
    expect(active(query)).toBeNull();
  });

  it('does not take Founders for active while its roles are loading', () => {
    const loading = getPillParams({ founderRoles: undefined, researchRoles: undefined });

    expect(getActivePill({ params: new URLSearchParams('roles=Founder'), pillParamsByKey: loading })).toBeNull();
  });
});

describe('members quick filters: hidden pills', () => {
  const roles = { data: ['Founder'], isError: false };

  it.each([
    ['unknown', undefined, true],
    ['under 10', { items: [], total: 9 }, true],
    ['10', { items: [], total: 10 }, false],
  ])('New this month with a total %s is hidden: %s', (_label, recent, isHidden) => {
    const hidden = getHiddenPills({ founderRoles: roles, researchRoles: roles, recent });

    expect(hidden.includes('recent')).toBe(isHidden);
  });

  it('hides a role pill whose roles failed or match nothing', () => {
    const hidden = getHiddenPills({
      founderRoles: { isError: true },
      researchRoles: { data: [], isError: false },
      recent: { items: [], total: 20 },
    });

    expect(hidden).toEqual(['founders', 'researchers']);
  });

  it('takes no pill for active that is hidden', () => {
    const params = new URLSearchParams('isRecent=true');

    expect(getActivePill({ params, pillParamsByKey, hiddenKeys: ['recent'] })).toBeNull();
    expect(getActivePill({ params, pillParamsByKey })).toBe('recent');
  });
});
