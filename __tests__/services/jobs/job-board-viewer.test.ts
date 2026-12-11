import {
  BOARD_VIEWER_STATES,
  canApplyToJobs,
  canShowJobInterest,
  deriveBoardViewer,
  getJobsAccessVerdict,
  areAllJobProfileSectionsFilled,
  isJobAspirant,
  isJobProfileComplete,
  isJobSearchStatus,
  JOB_ASPIRANT_POLICY_CODE,
  JOB_SEARCH_STATUS_OPTIONS,
  jobSearchStatusDisplayLabel,
  shouldApplyGoExternal,
} from '@/services/jobs/job-board-viewer';
import type { IJobTeam } from '@/types/jobs.types';
import { IUserInfo } from '@/types/shared.types';

const rbacUser = (
  status: NonNullable<IUserInfo['rbac']>['status'],
  policies: NonNullable<IUserInfo['rbac']>['policies'] = [],
): IUserInfo => ({
  uid: 'm1',
  rbac: { status, policies, effectivePermissions: [], roles: [] },
});

const JOB_ASPIRANT_POLICY = {
  uid: 'policy_job_aspirant',
  code: JOB_ASPIRANT_POLICY_CODE,
  name: 'Job Aspirant / Job Board',
  description: null,
  role: 'Job Aspirant',
  group: 'Job Board',
};

const legacyUser = (accessLevel: IUserInfo['accessLevel']): IUserInfo => ({ uid: 'm1', accessLevel });

/* `isProtocolLabsTeam` matches on either the uid or the name, so a team built
   from a name alone is a real PL record as far as every rule here is
   concerned — which is the point: the board's own data is matched both ways. */
const team = (over: Partial<IJobTeam> = {}): IJobTeam =>
  ({ uid: 't1', name: 'Acme', inAppApplyAvailable: true, ...over }) as IJobTeam;
const plTeam = (over: Partial<IJobTeam> = {}): IJobTeam => team({ name: 'Protocol Labs', ...over });

describe('getJobsAccessVerdict', () => {
  describe('access-control v2 (rbac.status)', () => {
    it.each([
      ['PENDING', 'pending'],
      ['VERIFIED', 'pending'],
      ['APPROVED', 'approved'],
      ['REJECTED', 'rejected'],
    ] as const)('%s → %s', (status, verdict) => {
      expect(getJobsAccessVerdict(rbacUser(status), true)).toBe(verdict);
    });

    it('treats a logged-in user with no rbac object as pending', () => {
      expect(getJobsAccessVerdict({ uid: 'm1', rbac: null }, true)).toBe('pending');
      expect(getJobsAccessVerdict({ uid: 'm1' }, true)).toBe('pending');
    });
  });

  describe('legacy (accessLevel)', () => {
    it.each([
      ['L0', 'pending'],
      ['L1', 'pending'],
      ['L2', 'approved'],
      ['L3', 'approved'],
      ['L4', 'approved'],
      ['L5', 'approved'],
      ['L6', 'approved'],
      ['Rejected', 'rejected'],
    ] as const)('%s → %s', (level, verdict) => {
      expect(getJobsAccessVerdict(legacyUser(level), false)).toBe(verdict);
    });

    it('treats a logged-in user with undefined accessLevel as pending', () => {
      expect(getJobsAccessVerdict({ uid: 'm1' }, false)).toBe('pending');
    });
  });

  it('returns pending for a null user on both branches', () => {
    expect(getJobsAccessVerdict(null, true)).toBe('pending');
    expect(getJobsAccessVerdict(null, false)).toBe('pending');
  });

  it('the branches read different systems — disagreement resolves by the selected branch', () => {
    const disagreeing: IUserInfo = { ...rbacUser('APPROVED'), accessLevel: 'L0' };
    expect(getJobsAccessVerdict(disagreeing, true)).toBe('approved');
    expect(getJobsAccessVerdict(disagreeing, false)).toBe('pending');

    const reversed: IUserInfo = { ...rbacUser('REJECTED'), accessLevel: 'L4' };
    expect(getJobsAccessVerdict(reversed, true)).toBe('rejected');
    expect(getJobsAccessVerdict(reversed, false)).toBe('approved');
  });
});

describe('canApplyToJobs', () => {
  it('is true only for the approved verdict', () => {
    expect(canApplyToJobs(rbacUser('APPROVED'), true)).toBe(true);
    expect(canApplyToJobs(rbacUser('VERIFIED'), true)).toBe(false);
    expect(canApplyToJobs(rbacUser('REJECTED'), true)).toBe(false);
    expect(canApplyToJobs(null, true)).toBe(false);
  });
});

describe('isJobAspirant', () => {
  it('is true when rbac.policies carries the Job Aspirant code', () => {
    expect(isJobAspirant(rbacUser('PENDING', [JOB_ASPIRANT_POLICY]))).toBe(true);
    expect(isJobAspirant(rbacUser('PENDING'))).toBe(false);
    expect(isJobAspirant(null)).toBe(false);
  });

  it('is true from Job Board signUpSource when the cookie has no policies', () => {
    expect(
      isJobAspirant({
        uid: 'm1',
        signUpSource: 'job-board',
        rbac: { status: 'VERIFIED', policies: [], effectivePermissions: [], roles: [] },
      }),
    ).toBe(true);
    expect(isJobAspirant({ uid: 'm1', signUpSource: 'job-board' })).toBe(true);
    expect(isJobAspirant({ uid: 'm1', signUpSource: 'website' })).toBe(false);
  });

  it('is false for a Job Board sign-up who selected a team', () => {
    expect(isJobAspirant({ uid: 'm1', signUpSource: 'job-board', mainTeamName: 'Acme' })).toBe(false);
    expect(
      isJobAspirant({
        uid: 'm1',
        signUpSource: 'job-board',
        mainTeamName: 'Acme',
        rbac: { status: 'PENDING', policies: [], effectivePermissions: [], roles: [] },
      }),
    ).toBe(false);
  });
});

/**
 * Where an application lands, and therefore where the light signal is offered —
 * `canShowJobInterest` below is built on this. It decided both of those things
 * with no coverage at all until it moved out of `useJobApplyFlow`.
 */
describe('shouldApplyGoExternal', () => {
  it('sends everyone off-site when the team takes no in-app applications', () => {
    const dead = { inAppApplyAvailable: false };
    /* Including Protocol Labs, and including an approved member: this disjunct
       is about a route that does not work, not about who is asking. */
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'approved', team: team(dead) })).toBe(true);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'approved', team: plTeam(dead) })).toBe(true);
  });

  it('keeps Protocol Labs in-app for everyone who can still reach Apply', () => {
    expect(shouldApplyGoExternal({ viewer: 'logged-out', verdict: 'pending', team: plTeam() })).toBe(false);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'pending', team: plTeam() })).toBe(false);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'approved', team: plTeam() })).toBe(false);
  });

  it('hands every other employer their own posting until the account is approved', () => {
    expect(shouldApplyGoExternal({ viewer: 'logged-out', verdict: 'pending', team: team() })).toBe(true);
    expect(
      shouldApplyGoExternal({ viewer: 'logged-out', verdict: 'pending', team: team(), isManual: true }),
    ).toBe(false);
    expect(
      shouldApplyGoExternal({
        viewer: 'logged-out',
        verdict: 'pending',
        team: team(),
        isManual: true,
        applyUrl: 'https://jobs.example/engineer',
      }),
    ).toBe(true);
    expect(
      shouldApplyGoExternal({
        viewer: 'profile-ready',
        verdict: 'approved',
        team: plTeam(),
        isManual: true,
        applyUrl: 'https://jobs.example/engineer',
      }),
    ).toBe(true);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'pending', team: team() })).toBe(true);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'approved', team: team() })).toBe(false);
  });

  it('treats a missing team as not Protocol Labs', () => {
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'pending', team: null })).toBe(true);
    expect(shouldApplyGoExternal({ viewer: 'profile-ready', verdict: 'approved', team: undefined })).toBe(false);
  });
});

/**
 * The decision table from the 2026-09-16 TG thread, one row per case.
 *
 * Every call carries a `viewer`/`verdict` pair because the rule is built on
 * `shouldApplyGoExternal`: the signal shows exactly where in-app Apply does not.
 * `aspirant` is pending-by-default, which is the ordinary Job Aspirant; the
 * approved one is spelled out where it matters.
 */
describe('canShowJobInterest', () => {
  const aspirant = rbacUser('PENDING', [JOB_ASPIRANT_POLICY]);
  const approvedAspirant = rbacUser('APPROVED', [JOB_ASPIRANT_POLICY]);

  const ask = (over: Partial<Parameters<typeof canShowJobInterest>[0]>) =>
    canShowJobInterest({
      isLoggedIn: true,
      userInfo: aspirant,
      viewer: 'profile-ready',
      verdict: 'pending',
      team: team(),
      ...over,
    });

  it('is withheld from an established, signed-in member', () => {
    expect(ask({ userInfo: rbacUser('APPROVED'), verdict: 'approved' })).toBe(false);
    expect(ask({ userInfo: legacyUser('L4'), verdict: 'approved' })).toBe(false);
  });

  it('is shown to a Job Aspirant on a role that sends them off-site', () => {
    expect(ask({ userInfo: aspirant })).toBe(true);
    expect(ask({ userInfo: { uid: 'm1', signUpSource: 'job-board' } })).toBe(true);
  });

  /* The 2026-09-16 narrowing. Protocol Labs takes applications in-app from
     everyone who can reach Apply — an unapproved Job Aspirant included — so
     that role shows Apply and nothing beside it. Before this rule the same
     person got both asks at once. */
  it('is withheld from a Job Aspirant on a Protocol Labs role they can apply to', () => {
    expect(ask({ userInfo: aspirant, team: plTeam() })).toBe(false);
  });

  /* The contested reading of rule 1, pinned deliberately. The ticket says "a job
     aspirant who cannot apply on the page (non-PL roles)", and the two halves
     disagree here: an APPROVED Job Aspirant on a non-PL role has working in-app
     Apply. We follow "cannot apply on the page" — a real application is the
     thing the light signal stands in for, so where one is available the signal
     has nothing to add. If product wants the parenthetical instead, this is the
     line to change, and it should be changed knowingly. */
  it('is withheld from an APPROVED Job Aspirant wherever Apply works in-app', () => {
    expect(ask({ userInfo: approvedAspirant, verdict: 'approved' })).toBe(false);
    expect(ask({ userInfo: approvedAspirant, verdict: 'approved', team: plTeam() })).toBe(false);
  });

  it('is withheld from a signed-out visitor regardless of any stale cookie userInfo', () => {
    expect(ask({ isLoggedIn: false, userInfo: null, viewer: 'logged-out' })).toBe(false);
    expect(ask({ isLoggedIn: false, userInfo: { uid: 'm1', signUpSource: 'job-board' }, viewer: 'logged-out' })).toBe(
      false,
    );
  });

  it('is shown to any signed-in member when the team does not take in-app applications', () => {
    const dead = { inAppApplyAvailable: false };
    const established = { userInfo: rbacUser('APPROVED'), verdict: 'approved' } as const;

    expect(ask({ ...established, team: team(dead) })).toBe(true);
    /* Protocol Labs included: this branch is about a route that does not work,
       and there is no in-app Apply to prefer over the signal. */
    expect(ask({ ...established, team: plTeam(dead) })).toBe(true);
    expect(ask({ ...established, isLoggedIn: false, viewer: 'logged-out', team: team(dead) })).toBe(false);
    expect(ask({ ...established, team: team() })).toBe(false);
  });
});

describe('JobSearchStatus', () => {
  it('guard accepts exactly the option values', () => {
    for (const option of JOB_SEARCH_STATUS_OPTIONS) {
      expect(isJobSearchStatus(option.value)).toBe(true);
    }
    expect(isJobSearchStatus('')).toBe(false);
    expect(isJobSearchStatus(null)).toBe(false);
    expect(isJobSearchStatus(undefined)).toBe(false);
    expect(isJobSearchStatus('open')).toBe(false);
  });

  it('labels known values and degrades unknown wire values to themselves', () => {
    expect(jobSearchStatusDisplayLabel('actively-looking')).toBe('Actively looking');
    expect(jobSearchStatusDisplayLabel('some-future-value')).toBe('some-future-value');
  });
});

describe('isJobProfileComplete', () => {
  it('requires both a role and an answered status', () => {
    expect(isJobProfileComplete({ role: 'Engineer' }, 'actively-looking')).toBe(true);
    expect(isJobProfileComplete({ role: 'Engineer' }, null)).toBe(false);
    expect(isJobProfileComplete({ role: '' }, 'actively-looking')).toBe(false);
    expect(isJobProfileComplete(null, 'actively-looking')).toBe(false);
  });

  it('reads mainTeam.role first, falling back to the flat role', () => {
    expect(isJobProfileComplete({ role: '', mainTeam: { role: 'CTO' } }, 'not-looking')).toBe(true);
    expect(isJobProfileComplete({ role: 'Engineer', mainTeam: null }, 'not-looking')).toBe(true);
  });

  it('falls back past an empty-string mainTeam.role (?? alone would not)', () => {
    expect(isJobProfileComplete({ role: 'Engineer', mainTeam: { role: '' } }, 'not-looking')).toBe(true);
    expect(isJobProfileComplete({ role: '   ', mainTeam: { role: '  ' } }, 'not-looking')).toBe(false);
  });
});

describe('areAllJobProfileSectionsFilled', () => {
  const filled = { role: 'Engineer', skills: [{ id: 's1', name: 'Rust' }], bio: '<p>Builder.</p>' };

  it('needs role, status, skills, bio and at least one experience', () => {
    expect(areAllJobProfileSectionsFilled(filled, 'actively-looking', 1)).toBe(true);
    expect(areAllJobProfileSectionsFilled(filled, 'actively-looking', 0)).toBe(false);
    expect(areAllJobProfileSectionsFilled({ ...filled, skills: [] }, 'actively-looking', 1)).toBe(false);
    expect(areAllJobProfileSectionsFilled({ ...filled, bio: '<p><br></p>' }, 'actively-looking', 1)).toBe(false);
    expect(areAllJobProfileSectionsFilled({ role: 'Engineer' }, 'actively-looking', 1)).toBe(false);
    expect(areAllJobProfileSectionsFilled(filled, null, 1)).toBe(false);
  });

  it('treats an image-only bio as filled', () => {
    expect(areAllJobProfileSectionsFilled({ ...filled, bio: '<p><img src="x.png"></p>' }, 'actively-looking', 1)).toBe(
      true,
    );
  });
});

describe('deriveBoardViewer', () => {
  const approved = rbacUser('APPROVED');

  it('logged out wins over everything — cookies answer it authoritatively', () => {
    expect(
      deriveBoardViewer({ isLoggedIn: false, userInfo: null, isResolved: false, profileComplete: false, useV2: true }),
    ).toBe('logged-out');
  });

  it('is resolving while logged-in sub-state queries are in flight', () => {
    expect(
      deriveBoardViewer({
        isLoggedIn: true,
        userInfo: approved,
        isResolved: false,
        profileComplete: true,
        useV2: true,
      }),
    ).toBe('resolving');
  });

  it.each([
    ['PENDING', 'pending-approval'],
    ['VERIFIED', 'pending-approval'],
    ['REJECTED', 'rejected'],
  ] as const)('settled %s → %s', (status, state) => {
    expect(
      deriveBoardViewer({
        isLoggedIn: true,
        userInfo: rbacUser(status),
        isResolved: true,
        profileComplete: false,
        useV2: true,
      }),
    ).toBe(state);
  });

  it('approved splits on profile completeness', () => {
    const base = { isLoggedIn: true, userInfo: approved, isResolved: true, useV2: true };
    expect(deriveBoardViewer({ ...base, profileComplete: true })).toBe('profile-ready');
    expect(deriveBoardViewer({ ...base, profileComplete: false })).toBe('profile-incomplete');
  });

  it.each(['PENDING', 'VERIFIED'] as const)(
    'a %s Job Aspirant skips the pending-approval banner and splits like approved',
    (status) => {
      const aspirant = rbacUser(status, [JOB_ASPIRANT_POLICY]);
      const base = { isLoggedIn: true, userInfo: aspirant, isResolved: true, useV2: true };
      expect(deriveBoardViewer({ ...base, profileComplete: true })).toBe('profile-ready');
      expect(deriveBoardViewer({ ...base, profileComplete: false })).toBe('profile-incomplete');
    },
  );

  it('a pending member without the Job Aspirant policy still waits', () => {
    expect(
      deriveBoardViewer({
        isLoggedIn: true,
        userInfo: rbacUser('PENDING'),
        isResolved: true,
        profileComplete: true,
        useV2: true,
      }),
    ).toBe('pending-approval');
  });

  it('a pending Job Board signUpSource skips the banner even without the policy on the cookie', () => {
    const fromCookie: IUserInfo = { ...rbacUser('VERIFIED'), signUpSource: 'job-board' };
    expect(
      deriveBoardViewer({
        isLoggedIn: true,
        userInfo: fromCookie,
        isResolved: true,
        profileComplete: true,
        useV2: true,
      }),
    ).toBe('profile-ready');
  });

  it('an approved Job Aspirant still splits on profile completeness', () => {
    const aspirant = rbacUser('APPROVED', [JOB_ASPIRANT_POLICY]);
    const base = { isLoggedIn: true, userInfo: aspirant, isResolved: true, useV2: true };
    expect(deriveBoardViewer({ ...base, profileComplete: true })).toBe('profile-ready');
    expect(deriveBoardViewer({ ...base, profileComplete: false })).toBe('profile-incomplete');
  });

  it('every derivable state is a member of BOARD_VIEWER_STATES', () => {
    const derived = deriveBoardViewer({
      isLoggedIn: true,
      userInfo: legacyUser('L3'),
      isResolved: true,
      profileComplete: true,
      useV2: false,
    });
    expect(BOARD_VIEWER_STATES).toContain(derived);
  });
});
