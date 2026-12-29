import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { buildLoginTarget } from '@/components/core/login/utils/loginRedirect';
import {
  cvFilterLabel,
  filterPool,
  poolFilterCount,
  readCandidatePoolArrival,
  readPoolQuery,
  roleKeywords,
  stripCandidatePoolUtmParams,
} from '@/services/jobs/candidate-pool.logic';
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
    expect(
      filterPool([older, newer, full], readPoolQuery(new URLSearchParams('sort=newest'))).map((item) => item.uid),
    ).toEqual(['newer', 'older', 'full']);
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

describe('candidate pool CV filter', () => {
  const ada = person({ uid: 'ada', name: 'Ada', hasCv: true, skills: ['Rust'], joinedAt: '2026-01-01T00:00:00.000Z' });
  const bob = person({ uid: 'bob', name: 'Bob', hasCv: false, skills: ['Rust'], completenessScore: 1 });
  const cleo = person({
    uid: 'cleo',
    name: 'Cleo',
    hasCv: true,
    skills: ['Rust'],
    searchText: 'storage',
    joinedAt: '2026-03-01T00:00:00.000Z',
  });
  const dan = person({
    uid: 'dan',
    name: 'Dan',
    hasCv: true,
    skills: ['Go'],
    completenessScore: 0.9,
    searchText: 'storage',
  });
  const uids = (search: string) =>
    filterPool([ada, bob, cleo, dan], readPoolQuery(new URLSearchParams(search))).map((item) => item.uid);

  it('keeps the people who have a CV, or the people who do not', () => {
    expect(uids('cv=yes')).toEqual(['dan', 'cleo', 'ada']);
    expect(uids('cv=no')).toEqual(['bob']);
  });

  it('keeps everybody when both options or neither is picked', () => {
    expect(uids('')).toEqual(['bob', 'dan', 'cleo', 'ada']);
    expect(uids('cv=yes|no')).toEqual(uids(''));
    expect(uids('cv=no|yes')).toEqual(uids(''));
  });

  it('combines with a search, another filter and the sort', () => {
    expect(uids('cv=yes&skill=Rust&sort=newest')).toEqual(['cleo', 'ada']);
    expect(uids('cv=yes&skill=Rust&q=storage')).toEqual(['cleo']);
    expect(uids('cv=no&q=storage')).toEqual([]);
  });

  it('counts each picked value and the search, not the sort', () => {
    const query = 'q=ada|b&cv=yes|no&skill=Rust|Go|C%257CD&country=Spain&sort=newest&open=ada';
    expect(poolFilterCount(new URLSearchParams(query))).toBe(7);
    expect(poolFilterCount(new URLSearchParams('q=%20&sort=newest'))).toBe(0);
  });

  it('clears with the rail', () => {
    useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams('cv=yes&sort=newest'));
    clearCandidatePoolFilters();
    expect(useCandidatePoolFilterStore.getState().params.toString()).toBe('sort=newest');
  });

  it('names the options', () => {
    expect(cvFilterLabel('yes')).toBe('With CV');
    expect(cvFilterLabel('no')).toBe('No CV');
  });
});

describe('candidate pool arrival', () => {
  const emptyUtms = {
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    utm_term: null,
    utm_content: null,
  };

  it('reads the announcement email source and landing UTM values', () => {
    expect(
      readCandidatePoolArrival(
        new URLSearchParams(
          'utm_source=job_candidates_announcement_email&utm_medium=email&utm_campaign=c1&utm_term=t1&utm_content=cta',
        ),
      ),
    ).toEqual({
      source: 'email',
      utm_source: 'job_candidates_announcement_email',
      utm_medium: 'email',
      utm_campaign: 'c1',
      utm_term: 't1',
      utm_content: 'cta',
    });
  });

  it('reads the modal source and landing UTM values', () => {
    expect(
      readCandidatePoolArrival(new URLSearchParams('utm_source=job_candidates_announcement_modal&utm_medium=modal')),
    ).toEqual({
      source: 'modal',
      utm_source: 'job_candidates_announcement_modal',
      utm_medium: 'modal',
      utm_campaign: null,
      utm_term: null,
      utm_content: null,
    });
  });

  it('treats utm_medium email or modal as that source', () => {
    expect(readCandidatePoolArrival(new URLSearchParams('utm_medium=email')).source).toBe('email');
    expect(readCandidatePoolArrival(new URLSearchParams('utm_medium=modal')).source).toBe('modal');
  });

  it('treats a missing or empty UTM set as organic', () => {
    expect(readCandidatePoolArrival(new URLSearchParams())).toEqual({ source: 'organic', ...emptyUtms });
    expect(readCandidatePoolArrival(new URLSearchParams('utm_source=%20&utm_medium='))).toEqual({
      source: 'organic',
      ...emptyUtms,
    });
  });

  it('strips only UTM params and keeps the other query fields and hash', () => {
    window.history.replaceState(
      {},
      '',
      '/jobs/candidates?q=rust&utm_source=job_candidates_announcement_email&utm_medium=email&open=ada#top',
    );
    stripCandidatePoolUtmParams();
    expect(window.location.pathname).toBe('/jobs/candidates');
    expect(window.location.search).toBe('?q=rust&open=ada');
    expect(window.location.hash).toBe('#top');
  });

  it('does not rewrite the URL when no UTM params are present', () => {
    window.history.replaceState({}, '', '/jobs/candidates?q=rust');
    const href = window.location.href;
    stripCandidatePoolUtmParams();
    expect(window.location.href).toBe(href);
  });

  it('keeps candidate pool UTM params on the sign-in redirect', () => {
    expect(
      buildLoginTarget({
        pathname: '/jobs/candidates',
        search: '?utm_source=job_candidates_announcement_email&utm_medium=email',
      }),
    ).toEqual({
      href: '/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email#login',
      scroll: false,
    });
  });
});
