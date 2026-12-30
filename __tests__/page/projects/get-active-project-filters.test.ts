import { getActiveProjectFilters } from '@/components/page/projects/utils/getActiveProjectFilters';
import { clearActiveFilters, removeActiveFilter } from '@/services/filters/activeFilters';

const read = (query: string, teamName?: string) => getActiveProjectFilters(new URLSearchParams(query), { teamName });
const ids = (query: string) => read(query).map((filter) => filter.id);
const remove = (query: string, id: string) => {
  const filter = read(query).find((item) => item.id === id);
  if (!filter) throw new Error(`no filter ${id}`);
  return Object.fromEntries(removeActiveFilter(new URLSearchParams(query), filter));
};

describe('getActiveProjectFilters', () => {
  it.each<[string, string, string[]]>([
    ['one filter per tag, joined by commas', 'tags=AI,Developer Tools', ['tags:AI', 'tags:Developer Tools']],
    ['focus areas, joined by "|"', 'focusAreas=Neurotech|AI', ['focusAreas:Neurotech', 'focusAreas:AI']],
    ['the toggles', 'isRecent=true&funding=true', ['isRecent', 'funding']],
    ['inactive projects', 'status=inactive', ['status']],
    ['nothing for the default status', 'status=active', []],
    [
      'collections only a link sets',
      'teamCollection=startups&memberCollection=founders',
      ['teamCollection', 'memberCollection'],
    ],
    ['nothing for collections the API does not know', 'teamCollection=all&memberCollection=Founders', []],
    ['nothing for sort, view and other params', 'sort=Name,desc&viewType=list&utm_source=x', []],
  ])('reads %s', (_name, query, expected) => {
    expect(ids(query)).toEqual(expected);
  });

  it('never shows the team uid', () => {
    expect(read('team=cltestuid', 'Protocol Labs')[0].label).toContain('Protocol Labs');
    expect(read('team=cltestuid')[0].label).not.toContain('cltestuid');
  });

  it('removes one tag and keeps the rest joined by commas', () => {
    expect(remove('tags=AI,DeFi,Web3&viewType=list', 'tags:DeFi')).toEqual({ tags: 'AI,Web3', viewType: 'list' });
  });

  it('clears the link-only collections too, and keeps sort and view', () => {
    const query =
      'teamCollection=startups&memberCollection=founders&team=t1&status=inactive&tags=AI,DeFi&searchBy=a&sort=Name,desc&viewType=list';
    const cleared = clearActiveFilters(new URLSearchParams(query), read(query));
    expect(Object.fromEntries(cleared)).toEqual({ sort: 'Name,desc', viewType: 'list' });
  });
});
