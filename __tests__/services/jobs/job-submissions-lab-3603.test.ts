/**
 * LAB-3603 service rules: the primary team default, the optional fields, every page of the private list,
 * and who gets the In review controls. Access to rows stays with the API; these are client rules only.
 */
const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

import {
  canSeeTeamReview,
  canSubmitRole,
  createSubmission,
  defaultSubmissionTeamUid,
  fetchSubmissionTeams,
  fetchSubmissionList,
  unionSubmissions,
  fetchSubmissions,
  matchesSubmissionFilter,
  mergePrivateRoles,
  type JobSubmissionItem,
} from '@/services/jobs/job-submissions';
import type { IUserInfo } from '@/types/shared.types';

const ok = (body: unknown) => ({ ok: true, json: async () => body });

const item = (overrides: Partial<JobSubmissionItem>): JobSubmissionItem => ({
  uid: 'sub-1',
  submissionUid: 'sub-1',
  jobOpeningUid: null,
  teamUid: 'team-1',
  teamName: 'Acme',
  title: 'New role',
  status: 'IN_REVIEW',
  roleCategory: 'Engineering',
  seniority: null,
  workMode: null,
  location: [],
  descriptionHtml: '<p>Build it.</p>',
  isManual: true,
  canEdit: false,
  canDecide: false,
  canApprove: false,
  canResubmit: false,
  canSetInactive: false,
  ...overrides,
});

const user = (overrides: Partial<IUserInfo> & { policies?: string[]; status?: string }): IUserInfo => {
  const { policies = [], status = 'APPROVED', ...rest } = overrides;
  return {
    uid: 'm1',
    rbac: {
      status,
      policies: policies.map((code) => ({ code })),
      effectivePermissions: [],
    },
    ...rest,
  } as unknown as IUserInfo;
};

// The API base comes from an env value the test does not set, so read the path against a stand-in host.
const urlOf = (call: unknown[]) => new URL(String(call[0]), 'http://localhost');

beforeEach(() => mockCustomFetch.mockReset());

describe('defaultSubmissionTeamUid (R2)', () => {
  const teams = [
    { uid: 'a', name: 'A' },
    { uid: 'b', name: 'B' },
  ];

  it('uses the primary team when the picker lists it', () => {
    expect(defaultSubmissionTeamUid(teams, 'b')).toBe('b');
  });

  it('leaves the field empty with no primary team or one the viewer cannot submit for', () => {
    expect(defaultSubmissionTeamUid(teams, null)).toBeNull();
    expect(defaultSubmissionTeamUid(teams, undefined)).toBeNull();
    expect(defaultSubmissionTeamUid(teams, 'other')).toBeNull();
  });
});

describe('fetchSubmissionTeams', () => {
  it('reads primaryTeamUid from the API', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ teams: [{ uid: 'a', name: 'A' }], primaryTeamUid: 'a' }));
    await expect(fetchSubmissionTeams()).resolves.toEqual({ teams: [{ uid: 'a', name: 'A' }], primaryTeamUid: 'a' });
  });

  it('treats an API without the field as no primary team', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ teams: [{ uid: 'a', name: 'A' }] }));
    await expect(fetchSubmissionTeams()).resolves.toEqual({ teams: [{ uid: 'a', name: 'A' }], primaryTeamUid: null });
  });
});

describe('createSubmission (R3, R4)', () => {
  it('sends empty optional fields as null and an empty list', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok(item({})));
    await createSubmission('team-1', {
      roleTitle: 'Engineer',
      roleCategory: 'Engineering',
      seniority: null,
      workMode: null,
      location: [],
      descriptionHtml: '<p>Build it.</p>',
      applyUrl: null,
    });
    const body = JSON.parse(mockCustomFetch.mock.calls[0][1].body);
    expect(body).toEqual({
      teamUid: 'team-1',
      roleTitle: 'Engineer',
      roleCategory: 'Engineering',
      seniority: null,
      workMode: null,
      location: [],
      descriptionHtml: '<p>Build it.</p>',
      applyUrl: null,
    });
  });
});

describe('fetchSubmissions', () => {
  const page = (from: number, count: number, extra: Partial<JobSubmissionItem> = {}) =>
    Array.from({ length: count }, (_, index) => item({ uid: `s${from + index}`, ...extra }));

  it('reads every page below the cap, so counts past 100 rows are right', async () => {
    mockCustomFetch
      .mockResolvedValueOnce(ok({ page: 1, limit: 100, total: 150, items: page(0, 100) }))
      .mockResolvedValueOnce(ok({ page: 2, limit: 100, total: 150, items: page(100, 50) }));

    const items = await fetchSubmissions();

    expect(items).toHaveLength(150);
    expect(mockCustomFetch).toHaveBeenCalledTimes(2);
    expect(urlOf(mockCustomFetch.mock.calls[1]).searchParams.get('page')).toBe('2');
  });

  it('counts a row once when it shows on two pages', async () => {
    mockCustomFetch
      .mockResolvedValueOnce(ok({ total: 101, items: page(0, 100) }))
      .mockResolvedValueOnce(ok({ total: 101, items: page(99, 2) }));

    const items = await fetchSubmissions();

    expect(items.map((row) => row.uid)).toHaveLength(101);
    expect(new Set(items.map((row) => row.uid)).size).toBe(101);
  });

  it('applies the filter again when the lab-2427 API strips status and teamUid', async () => {
    mockCustomFetch.mockResolvedValueOnce(
      ok({
        total: 3,
        items: [
          item({ uid: 'a', status: 'IN_REVIEW', teamUid: 'team-1' }),
          item({ uid: 'b', status: 'LIVE', teamUid: 'team-1', jobOpeningUid: 'job-b' }),
          item({ uid: 'c', status: 'IN_REVIEW', teamUid: 'team-2' }),
        ],
      }),
    );

    const items = await fetchSubmissions({ status: 'IN_REVIEW', teamUid: 'team-1' });

    const params = urlOf(mockCustomFetch.mock.calls[0]).searchParams;
    expect(params.get('status')).toBe('IN_REVIEW');
    expect(params.get('teamUid')).toBe('team-1');
    expect(items.map((row) => row.uid)).toEqual(['a']);
  });

  it('sends no filter params when there is no filter', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ total: 0, items: [] }));
    await fetchSubmissions();
    const params = urlOf(mockCustomFetch.mock.calls[0]).searchParams;
    expect(params.has('status')).toBe(false);
    expect(params.has('teamUid')).toBe(false);
  });

  it('stops at 50 pages and marks the list as not complete', async () => {
    let from = 0;
    mockCustomFetch.mockImplementation(async () => {
      const items = page(from, 100);
      from += 100;
      return ok({ total: 9000, items });
    });

    const list = await fetchSubmissionList();

    expect(mockCustomFetch).toHaveBeenCalledTimes(50);
    expect(list.items).toHaveLength(5000);
    expect(list.complete).toBe(false);
  });

  it('marks a list that ended below the cap as complete', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ total: 2, items: page(0, 2) }));
    await expect(fetchSubmissionList()).resolves.toMatchObject({ complete: true });
  });

  it('fails the whole read when a later page fails, so no partial count shows', async () => {
    mockCustomFetch
      .mockResolvedValueOnce(ok({ total: 150, items: page(0, 100) }))
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) });
    await expect(fetchSubmissionList()).rejects.toBeTruthy();
  });

  it('stops on a short page even when total is missing', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ items: page(0, 3) }));
    await expect(fetchSubmissions()).resolves.toHaveLength(3);
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
  });

  it('sends status=IN_REVIEW and teamUid, and keeps the API total when the API applied the filter', async () => {
    mockCustomFetch.mockResolvedValueOnce(
      ok({
        total: 2,
        items: [
          item({ uid: 'a', status: 'IN_REVIEW', teamUid: 'team-1' }),
          item({ uid: 'b', status: 'IN_REVIEW', teamUid: 'team-1' }),
        ],
      }),
    );
    const list = await fetchSubmissionList({ status: 'IN_REVIEW', teamUid: 'team-1' });
    const params = urlOf(mockCustomFetch.mock.calls[0]).searchParams;
    expect(params.get('status')).toBe('IN_REVIEW');
    expect(params.get('teamUid')).toBe('team-1');
    expect(list).toMatchObject({ total: 2, complete: true });
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
  });

  it('keeps a review total past one page without reading every org row', async () => {
    mockCustomFetch
      .mockResolvedValueOnce(ok({ total: 130, items: page(0, 100, { status: 'IN_REVIEW' }) }))
      .mockResolvedValueOnce(ok({ total: 130, items: page(100, 30, { status: 'IN_REVIEW' }) }));
    const list = await fetchSubmissionList({ status: 'IN_REVIEW' });
    expect(mockCustomFetch).toHaveBeenCalledTimes(2);
    expect(list).toMatchObject({ total: 130, complete: true });
    expect(list.items).toHaveLength(130);
  });

  it('gives no total when the lab-2427 API ignored status, and counts the matching rows', async () => {
    mockCustomFetch.mockResolvedValueOnce(
      ok({ total: 2, items: [item({ uid: 'a', status: 'IN_REVIEW' }), item({ uid: 'b', status: 'REJECTED' })] }),
    );
    const list = await fetchSubmissionList({ status: 'IN_REVIEW' });
    expect(list.total).toBeNull();
    expect(list.items.map((row) => row.uid)).toEqual(['a']);
  });

  it('gives no total when the API sends none', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ items: [] }));
    await expect(fetchSubmissionList({ status: 'IN_REVIEW' })).resolves.toMatchObject({ total: null });
  });

  it('reads one page for the shared list with maxPages 1, as on lab-2427', async () => {
    mockCustomFetch.mockResolvedValueOnce(ok({ total: 300, items: page(0, 100) }));
    const list = await fetchSubmissionList({}, { maxPages: 1 });
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
    expect(list.complete).toBe(false);
  });

  it('unionSubmissions keeps each row once, first list first', () => {
    const a = item({ uid: 'x', status: 'LIVE' });
    const b = item({ uid: 'x', status: 'IN_REVIEW' });
    expect(unionSubmissions([a], [b, item({ uid: 'y' })]).map((row) => [row.uid, row.status])).toEqual([
      ['x', 'LIVE'],
      ['y', item({ uid: 'y' }).status],
    ]);
  });

  it('matchesSubmissionFilter keeps every row with no filter', () => {
    expect(matchesSubmissionFilter(item({ status: 'REJECTED' }))).toBe(true);
  });
});

describe('canSeeTeamReview (R8, R12)', () => {
  const teams = new Set(['team-1']);

  it('lets a Directory Admin read any team', () => {
    expect(canSeeTeamReview(user({ roles: ['DIRECTORYADMIN'] }), new Set(), 'team-9')).toBe(true);
  });

  it('lets an approved member read their own team only', () => {
    expect(canSeeTeamReview(user({}), teams, 'team-1')).toBe(true);
    expect(canSeeTeamReview(user({}), teams, 'team-2')).toBe(false);
  });

  it('lets an approved Job Aspirant read their team, but not submit', () => {
    const aspirant = user({ policies: ['job_aspirant'] });
    expect(canSeeTeamReview(aspirant, teams, 'team-1')).toBe(true);
    expect(canSubmitRole(aspirant, [{ uid: 'team-1', name: 'Acme' }], 'team-1')).toBe(false);
  });

  it('refuses a member who is not approved, and a signed-out viewer', () => {
    expect(canSeeTeamReview(user({ status: 'PENDING' }), teams, 'team-1')).toBe(false);
    expect(canSeeTeamReview(null, teams, 'team-1')).toBe(false);
    expect(canSeeTeamReview(undefined, teams, 'team-1')).toBe(false);
  });
});

describe('mergePrivateRoles with approved manual rows (All jobs)', () => {
  it('shows an approved manual job once, from the public list', () => {
    const groups = [
      {
        team: { uid: 'team-1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [] },
        totalRoles: 1,
        roles: [
          {
            uid: 'job-1',
            roleTitle: 'Approved',
            roleCategory: null,
            seniority: null,
            location: [],
            workMode: null,
            applyUrl: null,
            lastUpdated: '2026-01-01T00:00:00.000Z',
            postedDate: null,
            detectionDate: null,
          },
        ],
      },
    ];
    const live = item({ uid: 'sub-live', status: 'LIVE', jobOpeningUid: 'job-1', title: 'Approved' });
    const managed = item({ uid: 'job-1', submissionUid: null, status: 'LIVE', jobOpeningUid: 'job-1' });

    const [merged] = mergePrivateRoles(groups, [live, managed, live]);

    expect(merged.roles.map((role) => role.uid)).toEqual(['job-1']);
    expect(merged.roles[0].listing?.status).toBe('LIVE');
  });

  it('shows a private non-live row once when two rows name the same job', () => {
    const inactive = item({ uid: 'sub-x', status: 'INACTIVE', jobOpeningUid: 'job-x' });
    const managed = item({ uid: 'job-x', submissionUid: null, status: 'INACTIVE', jobOpeningUid: 'job-x' });

    const [merged] = mergePrivateRoles([], [inactive, managed]);

    expect(merged.roles.map((role) => role.uid)).toEqual(['job-x']);
  });
});
