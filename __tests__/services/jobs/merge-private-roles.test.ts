import {
  addPrivateLocationCounts,
  mergePrivateRoles,
  upsertSubmission,
  type JobSubmissionItem,
} from '@/services/jobs/job-submissions';
import { getRoleListedDate } from '@/utils/jobs.utils';

import type { IJobTeamGroup } from '@/types/jobs.types';

const group = (uid: string): IJobTeamGroup => ({
  team: { uid, name: uid, logoUrl: null, focusAreas: [], subFocusAreas: [] },
  totalRoles: 1,
  roles: [
    {
      uid: `${uid}-role`,
      roleTitle: 'Public',
      roleCategory: null,
      seniority: null,
      location: [],
      workMode: null,
      applyUrl: 'https://example.com',
      lastUpdated: '2026-01-01T00:00:00.000Z',
      postedDate: null,
      detectionDate: '2026-01-01T00:00:00.000Z',
    },
  ],
});

const item = (overrides: Partial<JobSubmissionItem>): JobSubmissionItem => ({
  uid: 'sub-1',
  submissionUid: 'sub-1',
  jobOpeningUid: null,
  teamUid: 'team-1',
  teamName: 'Acme',
  title: 'New role',
  status: 'IN_REVIEW',
  roleCategory: 'Engineering',
  seniority: 'Senior (L4)',
  workMode: 'remote',
  location: ['Remote'],
  descriptionHtml: '<p>Build it.</p>',
  isManual: true,
  canEdit: false,
  canDecide: false,
  canApprove: false,
  canResubmit: false,
  canSetInactive: false,
  ...overrides,
});

describe('mergePrivateRoles', () => {
  it('keeps the public count and adds an in-review row', () => {
    const [merged] = mergePrivateRoles([group('team-1')], [item({})]);

    expect(merged.totalRoles).toBe(1);
    expect(merged.roles.map((role) => role.roleTitle)).toEqual(['Public', 'New role']);
    expect(merged.roles[1].listing?.status).toBe('IN_REVIEW');
  });

  it('labels a live submission on the existing row', () => {
    const [merged] = mergePrivateRoles(
      [group('team-1')],
      [item({ status: 'LIVE', jobOpeningUid: 'team-1-role', uid: 'sub-live' })],
    );

    expect(merged.roles).toHaveLength(1);
    expect(merged.roles[0].listing?.status).toBe('LIVE');
  });

  /* The board's list has no descriptions, and Edit fills its form from the row: an empty one would be saved. */
  /* The board's list has no descriptions, and Edit fills its form from the row. A role marked inactive stays in the
     public list until that list is read again. */
  it.each(['LIVE', 'INACTIVE', 'CLOSED'] as const)(
    'gives a %s row in the public list the description of its submission, for the edit form',
    (status) => {
      const board = group('team-1');
      board.roles[0].descriptionOmitted = true;
      const [merged] = mergePrivateRoles(
        [board],
        [item({ status, jobOpeningUid: 'team-1-role', uid: 'sub-1', canEdit: true })],
      );

      expect(merged.roles).toHaveLength(1);
      expect(merged.roles[0].listing?.status).toBe(status);
      expect(merged.roles[0].descriptionHtml).toBe('<p>Build it.</p>');
      expect(merged.roles[0].descriptionOmitted).toBeUndefined();
    },
  );

  it('hides a private row that misses the selected location', () => {
    const [merged] = mergePrivateRoles([group('team-1')], [item({ location: ['London'] })], ['Remote']);

    expect(merged.roles.map((role) => role.roleTitle)).toEqual(['Public']);
  });

  it('keeps a private row that matches the selected location', () => {
    const [merged] = mergePrivateRoles([group('team-1')], [item({ location: ['Remote'] })], ['Remote']);

    expect(merged.roles.map((role) => role.roleTitle)).toEqual(['Public', 'New role']);
  });

  it('adds non-live locations to the filter counts', () => {
    const counts = addPrivateLocationCounts(
      [{ value: 'Remote', count: 1 }],
      [item({ location: ['Remote'] }), item({ uid: 'sub-2', status: 'LIVE', location: ['Remote'] })],
    );

    expect(counts).toEqual([{ value: 'Remote', count: 2 }]);
  });

  it('adds a group when the team has no public roles', () => {
    const merged = mergePrivateRoles([], [item({ teamUid: 'team-9', teamName: 'Other' })]);

    expect(merged).toHaveLength(1);
    expect(merged[0].team.name).toBe('Other');
    expect(merged[0].totalRoles).toBe(0);
  });
});

/* LAB-3593 R1: the API sends no dates for private rows, so they show no age, not "26y ago". */
describe('mergePrivateRoles dates', () => {
  it.each(['IN_REVIEW', 'REJECTED', 'INACTIVE'] as const)('gives a %s row no placeholder date', (status) => {
    const [merged] = mergePrivateRoles([], [item({ status, jobOpeningUid: status === 'INACTIVE' ? 'job-1' : null })]);
    const role = merged.roles[0];

    expect(role.postedDate).toBeNull();
    expect(role.detectionDate).toBeNull();
    expect(getRoleListedDate(role)).toBeNull();
    expect(JSON.stringify(role)).not.toContain('2000-01-01');
  });

  it('keeps a real date when the API sends one', () => {
    const [merged] = mergePrivateRoles([], [item({ postedDate: '2026-12-01T00:00:00.000Z' })]);

    expect(getRoleListedDate(merged.roles[0])).toBe('2026-12-01T00:00:00.000Z');
  });
});

describe('upsertSubmission', () => {
  it('replaces the item for the same job with the written one', () => {
    const before = [
      item({ uid: 'a' }),
      item({ uid: 'job-1', submissionUid: null, jobOpeningUid: 'job-1', status: 'INACTIVE' }),
    ];
    const next = item({ uid: 'job-1', submissionUid: null, jobOpeningUid: 'job-1', status: 'LIVE' });

    expect(upsertSubmission(before, next).map((row) => [row.uid, row.status])).toEqual([
      ['a', 'IN_REVIEW'],
      ['job-1', 'LIVE'],
    ]);
  });

  it('puts a new item first and accepts an empty cache', () => {
    expect(upsertSubmission(undefined, item({ uid: 'x' })).map((row) => row.uid)).toEqual(['x']);
    expect(upsertSubmission([item({ uid: 'a' })], item({ uid: 'x' })).map((row) => row.uid)).toEqual(['x', 'a']);
  });
});
