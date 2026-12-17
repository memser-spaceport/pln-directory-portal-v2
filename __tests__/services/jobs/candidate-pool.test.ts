import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { filterPool, readPoolQuery, roleKeywords } from '@/services/jobs/candidate-pool.logic';
import { clearCandidatePoolFilters, useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

function person(overrides: Partial<CandidatePoolItem> & Pick<CandidatePoolItem, 'uid' | 'name'>): CandidatePoolItem {
  return {
    imageUrl: null,
    title: null,
    company: null,
    location: null,
    country: null,
    jobSearchStatus: null,
    skills: [],
    years: null,
    joinedAt: '2026-01-01T00:00:00.000Z',
    hasCv: false,
    cvFileName: null,
    completenessScore: 0,
    searchText: '',
    ...overrides,
  };
}

describe('candidate pool filters', () => {
  it('drops generic words from a role title', () => {
    expect(roleKeywords('Senior Protocol Engineer')).toEqual(['protocol']);
  });

  it('keeps a person who matches a skill, a status, a country, and a role keyword', () => {
    const ada = person({
      uid: 'ada',
      name: 'Ada',
      skills: ['Rust'],
      country: 'Germany',
      jobSearchStatus: 'actively-looking',
      searchText: 'protocol design',
      completenessScore: 0.2,
      joinedAt: '2026-02-01T00:00:00.000Z',
    });
    const bob = person({
      uid: 'bob',
      name: 'Bob',
      skills: ['Go'],
      country: 'Germany',
      jobSearchStatus: 'actively-looking',
      searchText: 'storage',
      completenessScore: 0.9,
    });
    const params = new URLSearchParams('skill=Rust&status=actively-looking&country=Germany&role=Protocol%20Engineer');
    expect(filterPool([bob, ada], readPoolQuery(params)).map((item) => item.uid)).toEqual(['ada']);
  });

  it('sorts by completeness, then by joined date', () => {
    const older = person({ uid: 'older', name: 'Older', completenessScore: 0.5, joinedAt: '2026-01-01T00:00:00.000Z' });
    const newer = person({ uid: 'newer', name: 'Newer', completenessScore: 0.5, joinedAt: '2026-06-01T00:00:00.000Z' });
    const full = person({ uid: 'full', name: 'Full', completenessScore: 1, joinedAt: '2025-01-01T00:00:00.000Z' });
    expect(filterPool([older, newer, full], readPoolQuery(new URLSearchParams())).map((item) => item.uid)).toEqual([
      'full',
      'newer',
      'older',
    ]);
    expect(filterPool([older, newer, full], readPoolQuery(new URLSearchParams('sort=newest'))).map((item) => item.uid)).toEqual([
      'newer',
      'older',
      'full',
    ]);
  });

  it('matches a search against the name and the CV text', () => {
    const ada = person({ uid: 'ada', name: 'Ada Lovelace', searchText: 'distributed systems' });
    expect(filterPool([ada], readPoolQuery(new URLSearchParams('q=lovelace')))).toHaveLength(1);
    expect(filterPool([ada], readPoolQuery(new URLSearchParams('q=distributed')))).toHaveLength(1);
    expect(filterPool([ada], readPoolQuery(new URLSearchParams('q=missing')))).toHaveLength(0);
  });

  it('keeps sort and the open profile when the rail clears', () => {
    useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams('q=rust&sort=newest&open=ada'));
    clearCandidatePoolFilters();
    expect(useCandidatePoolFilterStore.getState().params.toString()).toBe('sort=newest&open=ada');
  });
});
