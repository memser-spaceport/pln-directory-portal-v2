import { toMembersListQuery } from '@/services/members/utils/toMembersListQuery';

const query = (search: string) =>
  new URLSearchParams(toMembersListQuery(Object.fromEntries(new URLSearchParams(search))));
import Page from '@/app/members/(members-page)/@content/page';
import { getMemberListForQuery } from '@/app/actions/members.actions';

jest.mock('@/app/actions/members.actions', () => ({
  getMemberListForQuery: jest.fn().mockResolvedValue({ items: [], total: 0 }),
}));
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: jest.fn().mockResolvedValue({ isLoggedIn: false }),
}));
jest.mock('@/components/page/members/MemberInfiniteList', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/members/members-toolbar', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/members/MembersContentLoader', () => ({ MembersContentLoader: () => null }));

describe('toMembersListQuery', () => {
  it.each(['topics', 'roles', 'researchFocusAreas', 'investmentFocus'])('sends each %s value on its own', (param) => {
    expect(query(`${param}=AI|Web3`).getAll(param)).toEqual(['AI', 'Web3']);
  });

  it('asks for office hours with topics, and leaves the URL params as they are', () => {
    const searchParams = { topics: 'AI' };
    expect(new URLSearchParams(toMembersListQuery(searchParams)).get('hasOfficeHours')).toBe('true');
    expect(searchParams).toEqual({ topics: 'AI' });
    expect(query('roles=Founder').has('hasOfficeHours')).toBe(false);
  });

  it('asks for investors with an investor type, who may invest both ways', () => {
    const sent = query('investorType=ANGEL');
    expect(sent.getAll('investorType')).toEqual(['ANGEL', 'ANGEL_AND_FUND']);
    expect(sent.get('isInvestor')).toBe('true');
    expect(query('roles=Founder').has('investorType')).toBe(false);
  });

  it.each(['hasOfficeHours', 'isInvestor'])('does not send %s=false, which the API reads as on', (param) => {
    expect(query(`${param}=false`).has(param)).toBe(false);
    expect(query(`${param}=true`).get(param)).toBe('true');
  });

  it('sends the other params as they are', () => {
    const sent = query('collection=founders&search=anna&isRecent=true&sort=Name,desc');
    expect(Object.fromEntries(sent)).toEqual({
      collection: 'founders',
      search: 'anna',
      isRecent: 'true',
      sort: 'name:desc',
    });
  });
});

describe('the first page of the members list', () => {
  it('asks for the filters of the URL, each investment focus on its own', async () => {
    await Page({ searchParams: Promise.resolve({ investmentFocus: 'AI|Web3', hasOfficeHours: 'false' }) });

    const [query, page] = (getMemberListForQuery as jest.Mock).mock.calls[0];
    const sent = new URLSearchParams(query);
    expect(sent.getAll('investmentFocus')).toEqual(['AI', 'Web3']);
    expect(sent.has('hasOfficeHours')).toBe(false);
    expect(page).toBe(1);
  });
});
