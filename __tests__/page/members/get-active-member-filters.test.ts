import { getActiveMemberFilters } from '@/components/page/members/utils/getActiveMemberFilters';
import { clearActiveFilters, removeActiveFilter } from '@/services/filters/activeFilters';

const read = (query: string) => getActiveMemberFilters(new URLSearchParams(query));
const ids = (query: string) => read(query).map((filter) => filter.id);
const remove = (query: string, id: string) => {
  const filter = read(query).find((item) => item.id === id);
  if (!filter) throw new Error(`no filter ${id}`);
  return Object.fromEntries(removeActiveFilter(new URLSearchParams(query), filter));
};

describe('getActiveMemberFilters', () => {
  it.each<[string, string, string[]]>([
    ['one filter per list value', 'topics=AI|DeFi&roles=Founder', ['topics:AI', 'topics:DeFi', 'roles:Founder']],
    ['topics without an office hours filter', 'topics=AI', ['topics:AI']],
    ['office hours when chosen', 'hasOfficeHours=true', ['hasOfficeHours']],
    ['no office hours beside topics, which ask for them anyway', 'topics=AI&hasOfficeHours=true', ['topics:AI']],
    [
      'no "All investors" beside an investor type, which asks for them anyway',
      'isInvestor=true&investorType=FUND',
      ['investorType:FUND'],
    ],
    ['the other toggles', 'isPortCoFounder=true&isInvestor=true', ['isPortCoFounder', 'isInvestor']],
    [
      'collections, a retired one included',
      'collection=plStaff&teamCollection=startups',
      ['collection', 'teamCollection'],
    ],
    [
      'research focus areas',
      'researchFocusAreas=Neurotech|AI',
      ['researchFocusAreas:Neurotech', 'researchFocusAreas:AI'],
    ],
    ['nothing for collections the API does not know here', 'collection=recent&teamCollection=all', []],
    ['nothing for the All collection', 'collection=all', []],
    ['New this month and search', 'isRecent=true&search=anna', ['isRecent', 'search']],
    ['nothing for toggles that are off', 'isInvestor=false&hasOfficeHours=false&isRecent=false', []],
    ['nothing for sort and other params', 'sort=Name,desc&utm_source=x&dialog=y', []],
    ['nothing for params the API ignores', 'stage=SEED&industry=AI&activity=x&program=y', []],
  ])('reads %s', (_name, query, expected) => {
    expect(ids(query)).toEqual(expected);
  });

  it('keeps a "|" inside a role, and reads investment focus unescaped, as its control does', () => {
    const query = new URLSearchParams({ roles: 'A%7CB|C', investmentFocus: 'A%7CB|C' }).toString();
    expect(ids(query)).toEqual(['roles:A|B', 'roles:C', 'investmentFocus:A%7CB', 'investmentFocus:C']);
    expect(remove(query, 'roles:C').roles).toBe('A%7CB');
    expect(remove(query, 'investmentFocus:C').investmentFocus).toBe('A%7CB');
  });

  it('names investor types as the rail does, and shows an unknown one as it is', () => {
    expect(read('investorType=ANGEL|FUND|X').map(({ label }) => label)).toEqual([
      'Angel Investor',
      'Invest through fund(s)',
      'X',
    ]);
  });

  it('removes one investor filter and leaves the others, which work on their own here', () => {
    const details = 'minTypicalCheckSize=1000&investmentFocus=AI';
    expect(remove(`isInvestor=true&${details}`, 'isInvestor')).toEqual({
      minTypicalCheckSize: '1000',
      investmentFocus: 'AI',
    });
    expect(remove(`investorType=ANGEL|FUND&${details}`, 'investorType:ANGEL').investorType).toBe('FUND');
  });

  it('clears the collections and every filter, and keeps sort', () => {
    const query = 'collection=founders&teamCollection=startups&topics=AI|DeFi&maxTypicalCheckSize=5&sort=Name,desc';
    const cleared = clearActiveFilters(new URLSearchParams(query), read(query));
    expect(Object.fromEntries(cleared)).toEqual({ sort: 'Name,desc' });
  });
});
