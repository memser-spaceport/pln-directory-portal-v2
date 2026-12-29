import { formatAiAppOwnerNames, getAiAppOwners } from '@/services/ai-apps/ai-apps.service';

describe('getAiAppOwners', () => {
  const member = { uid: 'm-1', name: 'Ada', image: null };

  it('returns owners when the API sends them', () => {
    const owners = [member, { uid: 'm-2', name: 'Remi', image: null }];
    expect(getAiAppOwners({ member, owners })).toEqual(owners);
  });

  it('falls back to the primary owner when owners is absent', () => {
    expect(getAiAppOwners({ member })).toEqual([member]);
  });
});

describe('formatAiAppOwnerNames', () => {
  it('names every owner', () => {
    expect(formatAiAppOwnerNames([{ name: 'Ada' }])).toBe('Ada');
    expect(formatAiAppOwnerNames([{ name: 'Ada' }, { name: 'Remi' }])).toBe('Ada and Remi');
    expect(formatAiAppOwnerNames([{ name: 'Ada' }, { name: 'Remi' }, { name: 'Diego' }])).toBe('Ada, Remi, and Diego');
  });
});
