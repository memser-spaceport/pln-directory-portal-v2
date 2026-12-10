import { addPrivateLocationCounts, mergePrivateRoles, type JobSubmissionItem } from '@/services/jobs/job-submissions';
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
