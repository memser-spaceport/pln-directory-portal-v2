import { renderHook, act, waitFor } from '@testing-library/react';

const mockFetchJobByUid = jest.fn();
jest.mock('@/services/jobs/jobs.service', () => ({
  fetchJobByUid: (...args: unknown[]) => mockFetchJobByUid(...args),
}));

const mockFetchSubmissions = jest.fn();
jest.mock('@/services/jobs/job-submissions', () => ({
  ...jest.requireActual('@/services/jobs/job-submissions'),
  fetchSubmissions: (...args: unknown[]) => mockFetchSubmissions(...args),
}));

let mockSearch = '';
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

import { useJobDetailDeepLink } from '@/components/page/jobs/hooks/useJobDetailDeepLink';
import type { useJobApplyFlow, JobDetailTarget } from '@/components/page/jobs/hooks/useJobApplyFlow';
import type { IJobRole, IJobTeam } from '@/types/jobs.types';

type Flow = ReturnType<typeof useJobApplyFlow>;

const role = { uid: 'role-1', roleTitle: 'Engineer' } as unknown as IJobRole;
const team = { uid: 'team-1', name: 'Acme' } as unknown as IJobTeam;
const target: JobDetailTarget = { role, teamId: team.uid, teamName: team.name, team };

const openDetail = jest.fn();
const closeFlow = jest.fn();

/** Only the three members this hook actually reads. */
const flowAt = (state: Flow['state']): Flow => ({ state, onViewJob: openDetail, close: closeFlow }) as unknown as Flow;

const IDLE = flowAt({ step: 'idle' });

const search = () => new URL(window.location.href).search;

const setUrl = (url: string) => window.history.replaceState({}, '', url);

const render = (enabled: boolean, flow: Flow = IDLE, isLoggedIn = true) =>
  renderHook(
    ({ f }: { f: Flow }) => useJobDetailDeepLink({ enabled, isLoggedIn, groups: [], isLoading: false, flow: f }),
    {
      initialProps: { f: flow },
    },
  );

beforeEach(() => {
  openDetail.mockClear();
  closeFlow.mockClear();
  mockFetchJobByUid.mockReset();
  mockFetchSubmissions.mockReset();
  mockSearch = '';
  setUrl('/teams/team-1');
});

/**
 * `enabled` used to gate only the open-from-URL effect while the wrapped
 * callbacks wrote `?job=` unconditionally. A surface that wants the flow without
 * the param — the team profile, whose share links point at `/jobs` — would have
 * stamped one on its own URL anyway. These are the assertions that keep it honest.
 */
describe('useJobDetailDeepLink when disabled', () => {
  it('opens the flow without touching the URL', () => {
    const { result } = render(false);

    act(() => result.current.onViewJob(target));

    expect(openDetail).toHaveBeenCalledWith(target);
    expect(search()).toBe('');
  });

  it('closes the flow without touching the URL', () => {
    setUrl('/teams/team-1?tab=roles');
    const { result } = render(false);

    act(() => result.current.close());

    expect(closeFlow).toHaveBeenCalled();
    expect(search()).toBe('?tab=roles');
  });

  it('leaves the param alone when the flow steps off the reading step', () => {
    setUrl('/teams/team-1?job=someone-elses-uid');
    const { rerender } = render(false);

    rerender({ f: flowAt({ step: 'flow', target, at: 'profile', coverLetterDraft: '' }) });

    expect(search()).toBe('?job=someone-elses-uid');
  });

  it('is a true passthrough — the flow object comes back unwrapped', () => {
    const { result } = render(false);

    expect(result.current).toBe(IDLE);
  });
});

describe('useJobDetailDeepLink when enabled', () => {
  it('writes ?job= as the drawer opens', () => {
    const { result } = render(true);

    act(() => result.current.onViewJob(target));

    expect(openDetail).toHaveBeenCalledWith(target);
    expect(search()).toBe('?job=role-1');
  });

  it('clears ?job= as the drawer closes, keeping other params', () => {
    setUrl('/jobs?tags=eng&job=role-1');
    const { result } = render(true);

    act(() => result.current.close());

    expect(closeFlow).toHaveBeenCalled();
    expect(search()).toBe('?tags=eng');
  });

  it('clears ?job= when the flow steps off the reading step', () => {
    setUrl('/jobs?job=role-1');
    const { rerender } = render(true);

    rerender({ f: flowAt({ step: 'flow', target, at: 'profile', coverLetterDraft: '' }) });

    expect(search()).toBe('');
  });

  it('wraps the flow rather than returning it', () => {
    const { result } = render(true);

    expect(result.current).not.toBe(IDLE);
    expect(result.current.state).toBe(IDLE.state);
  });
});

describe('LAB-3838: the tab title of a role link', () => {
  const ROLE_TITLE = 'Engineer at Acme | Protocol Labs Jobs';
  const BOARD_TITLE = 'Protocol Labs Jobs | LabOS';
  /** The observer answers in a microtask. */
  const settle = () => act(async () => {});

  beforeEach(() => {
    setUrl('/jobs?job=role-1');
    document.title = ROLE_TITLE;
  });

  it("keeps the role's title while its drawer is open, and takes the board's when it closes", async () => {
    const { result } = render(true);
    await settle();
    expect(document.title).toBe(ROLE_TITLE);

    act(() => result.current.close());
    expect(document.title).toBe(BOARD_TITLE);
  });

  it("takes the board's title when the flow goes on to the profile", () => {
    const { rerender } = render(true);

    rerender({ f: flowAt({ step: 'flow', target, at: 'profile', coverLetterDraft: '' }) });

    expect(document.title).toBe(BOARD_TITLE);
  });

  it("puts the board's title back when Back brings the link's title to the board", async () => {
    const { result } = render(true);
    act(() => result.current.close());

    document.title = ROLE_TITLE;
    await settle();

    expect(document.title).toBe(BOARD_TITLE);
  });

  it('leaves the title of the next page alone', async () => {
    const { result, unmount } = render(true);
    act(() => result.current.close());

    setUrl('/teams/team-1');
    document.title = 'Acme';
    await settle();
    expect(document.title).toBe('Acme');

    setUrl('/jobs');
    unmount();
    document.title = 'Jobs elsewhere';
    await settle();
    expect(document.title).toBe('Jobs elsewhere');
  });

  it('does not touch the title when disabled', () => {
    setUrl('/jobs');
    const { result } = render(false);
    act(() => result.current.close());
    expect(document.title).toBe(ROLE_TITLE);
  });
});

describe('LAB-3698: a link to a job the board has not loaded', () => {
  const inReview = {
    uid: 'sub-1',
    submissionUid: 'sub-1',
    jobOpeningUid: null,
    teamUid: 'team-1',
    teamName: 'Acme',
    title: 'Engineer',
    status: 'IN_REVIEW',
    roleCategory: 'Engineering',
    location: ['Lisbon'],
  };

  const openLink = (uid: string) => {
    mockSearch = `job=${uid}`;
    setUrl(`/jobs?job=${uid}`);
  };

  it('opens a job in review for a viewer who can read it, and keeps the param', async () => {
    openLink('sub-1');
    mockFetchJobByUid.mockResolvedValue(null);
    mockFetchSubmissions.mockResolvedValue([inReview]);
    render(true);

    await waitFor(() => expect(openDetail).toHaveBeenCalled());
    expect(openDetail.mock.calls[0][0]).toMatchObject({
      teamName: 'Acme',
      role: { uid: 'sub-1', listing: { status: 'IN_REVIEW' } },
    });
    expect(mockFetchSubmissions).toHaveBeenCalledWith({ status: 'IN_REVIEW' });
    expect(search()).toBe('?job=sub-1');
  });

  it('drops the param when the job is in no list the viewer can read', async () => {
    openLink('sub-2');
    mockFetchJobByUid.mockResolvedValue(null);
    mockFetchSubmissions.mockResolvedValue([inReview]);
    render(true);

    await waitFor(() => expect(search()).toBe(''));
    expect(openDetail).not.toHaveBeenCalled();
  });

  it('asks for no private rows when signed out, or when the job is live', async () => {
    openLink('sub-1');
    mockFetchJobByUid.mockResolvedValue(null);
    render(true, IDLE, false);
    await waitFor(() => expect(search()).toBe(''));

    openLink('role-1');
    mockFetchJobByUid.mockResolvedValue({ team, roles: [role], totalRoles: 1 });
    render(true);
    await waitFor(() => expect(openDetail).toHaveBeenCalled());
    expect(mockFetchSubmissions).not.toHaveBeenCalled();
  });
});
