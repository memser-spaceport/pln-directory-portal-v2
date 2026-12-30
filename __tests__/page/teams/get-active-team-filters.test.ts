import { getActiveTeamFilters } from '@/components/page/teams/utils/getActiveTeamFilters';
import { clearActiveFilters, removeActiveFilter } from '@/services/filters/activeFilters';

const read = (query: string, isDirectoryAdmin = false) =>
  getActiveTeamFilters(new URLSearchParams(query), { isDirectoryAdmin });
const ids = (query: string, isDirectoryAdmin = false) => read(query, isDirectoryAdmin).map((filter) => filter.id);
const remove = (query: string, id: string) => {
  const filter = read(query).find((item) => item.id === id);
  if (!filter) throw new Error(`no filter ${id}`);
  return Object.fromEntries(removeActiveFilter(new URLSearchParams(query), filter));
};

describe('getActiveTeamFilters', () => {
  it.each<[string, string, string[]]>([
    ['one filter per list value', 'tags=AI|Web3&fundingStage=Seed', ['tags:AI', 'tags:Web3', 'fundingStage:Seed']],
    ['a repeated value once', 'tags=AI|AI', ['tags:AI']],
    ['focus areas', 'focusAreas=Neurotech|AI %26 Robotics', ['focusAreas:Neurotech', 'focusAreas:AI & Robotics']],
    ['the check size range once', 'minTypicalCheckSize=1000&maxTypicalCheckSize=5000', ['typicalCheckSize']],
    ['one end of the range', 'maxTypicalCheckSize=5000', ['typicalCheckSize']],
    ['search text', 'searchBy=%20labs%20', ['searchBy']],
    ['priorities for every viewer, but not the ones the API ignores', 'priorities=1|6|P2', ['priorities:1']],
    [
      'teams with no priority, as the rail and as a link write them',
      'priorities=99|NA',
      ['priorities:99', 'priorities:NA'],
    ],
    [
      'the affiliation lists',
      'membershipSources=Direct&communityAffiliations=FIL Dev',
      ['membershipSources:Direct', 'communityAffiliations:FIL Dev'],
    ],
    ['New this month', 'isRecent=true', ['isRecent']],
    ['a collection only a link sets', 'memberCollection=founders', ['memberCollection']],
    ['a retired collection the API still knows', 'memberCollection=plStaff', ['memberCollection']],
    ['nothing for the All collection', 'memberCollection=all', []],
    ['nothing for a collection in another case', 'memberCollection=Founders', []],
    ['nothing for an unknown collection', 'memberCollection=constructor', []],
    ['nothing for a check size of zero or not a number', 'minTypicalCheckSize=0&maxTypicalCheckSize=abc', []],
    ['the R&D pill once, in any order', 'tags=BCI|DeSci', ['research']],
    [
      'its tags apart when another pill filter is on',
      'tags=BCI|DeSci&isFund=true',
      ['isFund', 'tags:BCI', 'tags:DeSci'],
    ],
    ['nothing for toggles that are off or blank', 'isFund=false&startups=&tags=|&searchBy=%20', []],
    [
      'nothing for sort, page, the Following tab and other params',
      'sort=Name,desc&page=2&followingOnly=true&utm_source=x',
      [],
    ],
    [
      'nothing for params the API ignores',
      'includeFriends=true&officeHoursOnly=true&isHost=true&isSponsor=true&technology=IPFS&asks=all',
      [],
    ],
  ])('reads %s', (_name, query, expected) => {
    expect(ids(query)).toEqual(expected);
  });

  it('shows the status to a Directory Admin only, and not when it is the default', () => {
    expect(ids('status=INACTIVE', true)).toEqual(['status']);
    expect(ids('status=ALL', true)).toEqual(['status']);
    expect(ids('status=ACTIVE', true)).toEqual([]);
    expect(ids('status=INACTIVE')).toEqual([]);
    // The API ignores it next to a member collection it knows.
    expect(ids('status=INACTIVE&memberCollection=founders', true)).toEqual(['memberCollection']);
    expect(ids('status=INACTIVE&memberCollection=unknown', true)).toEqual(['status']);
  });

  it('names what the URL holds as a code', () => {
    const labels = read('memberCollection=founders&priorities=2').map((filter) => filter.label);
    expect(labels).toEqual(['Members: Founders', 'Priority 2']);
  });

  it.each<[string, string]>([
    ['minTypicalCheckSize=50000&maxTypicalCheckSize=1000000', 'Check size $50K to $1M'],
    ['minTypicalCheckSize=1250000', 'Check size from $1.25M'],
    ['maxTypicalCheckSize=50000', 'Check size up to $50K'],
    ['minTypicalCheckSize=0&maxTypicalCheckSize=50000', 'Check size up to $50K'],
  ])('writes the check size of %s', (query, label) => {
    expect(read(query).map((filter) => filter.label)).toEqual([label]);
  });

  it('removes one value and keeps the rest of the list', () => {
    expect(remove('tags=AI|Web3|DeFi&sort=Name,desc', 'tags:Web3')).toEqual({ tags: 'AI|DeFi', sort: 'Name,desc' });
    expect(remove('tags=AI&searchBy=lab', 'tags:AI')).toEqual({ searchBy: 'lab' });

    // The params belong to the filter store: they are copied, not changed.
    const params = new URLSearchParams('tags=AI');
    removeActiveFilter(params, read('tags=AI')[0]);
    expect(params.get('tags')).toBe('AI');
  });

  it('keeps a "|" inside a value of a checkbox list', () => {
    const query = new URLSearchParams({ tags: 'A%7CB|C' }).toString();
    expect(ids(query)).toEqual(['tags:A|B', 'tags:C']);
    expect(remove(query, 'tags:C')).toEqual({ tags: 'A%7CB' });
    expect(remove(query, 'tags:A|B')).toEqual({ tags: 'C' });
  });

  it.each(['focusAreas', 'investmentFocus'])('reads and writes %s unescaped, as its control does', (param) => {
    const query = new URLSearchParams({ [param]: 'A%7CB|C' }).toString();
    expect(ids(query)).toEqual([`${param}:A%7CB`, `${param}:C`]);
    expect(remove(query, `${param}:C`)).toEqual({ [param]: 'A%7CB' });
  });

  it('removes the fund details with the fund filter, as the rail switch does', () => {
    const query = 'isFund=true&minTypicalCheckSize=1000&maxTypicalCheckSize=5000&investmentFocus=AI|Web3&tags=AI';
    expect(remove(query, 'isFund')).toEqual({ tags: 'AI' });
    expect(remove(query, 'typicalCheckSize')).toEqual({ isFund: 'true', investmentFocus: 'AI|Web3', tags: 'AI' });
    expect(remove(query, 'investmentFocus:AI').investmentFocus).toBe('Web3');
  });

  it('names an investment focus apart from the tag of the same name', () => {
    expect(read('tags=AI&investmentFocus=AI').map(({ label }) => label)).toEqual(['AI', 'Invests in AI']);
  });

  it('clears every filter it lists and keeps sort and the Following tab', () => {
    const query =
      'startups=true&memberCollection=founders&searchBy=lab&tags=AI|Web3&minTypicalCheckSize=5&sort=Name,desc&followingOnly=true';
    const params = new URLSearchParams(query);
    expect(read(query)).toHaveLength(6);
    expect(Object.fromEntries(clearActiveFilters(params, read(query)))).toEqual({
      sort: 'Name,desc',
      followingOnly: 'true',
    });
    expect(params.toString()).toBe(new URLSearchParams(query).toString());
  });
});
