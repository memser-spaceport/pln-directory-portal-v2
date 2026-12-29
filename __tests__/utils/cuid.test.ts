import { cuidCreatedAt } from '@/utils/cuid';

describe('cuidCreatedAt', () => {
  it('reads the creation time from a cuid', () => {
    expect(cuidCreatedAt('ch72gsb320000udocl363eofy')?.toISOString()).toBe('2012-09-13T23:03:12.926Z');
    expect(cuidCreatedAt('cmvehmo000000abcdefghijkl')?.toISOString()).toBe('2026-10-19T00:00:00.000Z');
  });

  it.each([
    ['a hand-made uid', 'manual_mgw5yio0'],
    ['a Postgres-style uid', '6e0a979c-e583-4204-8930-21561dded0d5'],
    ['a cuid2, which carries no time', 'cz2jq0x7k9m3n5p8r1t4v6w0'],
    ['a longer string', 'ch72gsb320000udocl363eofyx'],
    ['a time in the future', 'czzzzzzzz0000abcdefghijkl'],
    ['nothing', ''],
  ])('gives null for %s', (_, uid) => {
    expect(cuidCreatedAt(uid)).toBeNull();
  });
});
