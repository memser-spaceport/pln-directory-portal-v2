/**
 * LAB-3772: a description or README save changes only that field, whatever the page loaded, and every project save
 * expires the cached project before the page moves on.
 *
 * The fake API keeps the backend's PUT rules: a body with no `contributingTeams` removes them, `focusAreas` is required,
 * and a null `kpis`, `readMe` or `projectLinks` is refused.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

const push = jest.fn();
const refresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, back: jest.fn() }),
  usePathname: () => '/projects/p1',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
const mockAnalytics = new Proxy({} as Record<string, jest.Mock>, {
  get: (target, name: string) => (target[name] ??= jest.fn()),
});
jest.mock('@/analytics/project.analytics', () => ({ useProjectAnalytics: () => mockAnalytics }));
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() },
}));
jest.mock('@/services/teams.service', () => ({ getTeamsForProject: jest.fn() }));
jest.mock('@/services/members.service', () => ({ getMembersForProjectForm: jest.fn() }));
jest.mock('@/components/ui/RichTextEditor/RichTextEditor', () => ({
  __esModule: true,
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="editor" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
jest.mock('md-editor-rt', () => ({
  MdEditor: ({ modelValue, onChange }: { modelValue: string; onChange: (v: string) => void }) => (
    <textarea aria-label="markdown editor" value={modelValue} onChange={(e) => onChange(e.target.value)} />
  ),
  MdPreview: ({ modelValue }: { modelValue: string }) => <div>{modelValue}</div>,
}));

import { updateTag } from 'next/cache';
import AddEditProjectForm from '@/components/page/add-edit-project/add-edit-project-form';
import { AdditionalDetails } from '@/components/page/project-details/additional-details';
import Description from '@/components/page/project-details/description';
import { toast } from '@/components/core/ToastContainer';
import { getProject } from '@/services/projects.service';

// jsdom has no structuredClone.
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const initial = () => ({
  uid: 'p1',
  name: 'Lab Tool',
  tagline: 'Old tagline',
  description: 'Old description',
  readMe: 'Old readme' as string | null,
  lookingForFunding: true,
  contactEmail: 'tool@example.com' as string | null,
  maintainingTeamUid: 't1',
  maintainingTeam: { uid: 't1', name: 'Makers' },
  logoUid: 'logo1' as string | null,
  logo: { uid: 'logo1', url: 'https://example.com/logo.png' },
  tags: ['AI'] as string[] | null,
  kpis: [{ key: 'Users', value: '10' }] as unknown[] | null,
  projectLinks: [{ name: 'Site', url: 'https://example.com' }] as unknown[] | null,
  contributingTeams: [{ uid: 't2', name: 'Helpers', logo: { url: 'x' } }],
  contributions: [{ uid: 'c1', member: { uid: 'm1', name: 'Ada' } }],
  projectFocusAreas: [{ uid: 'f1', title: 'Digital Human Rights' }],
});

let api: ReturnType<typeof initial>;
let calls: { method: string; url: string; cache?: string; body?: any }[];
let failNext: string | null;
/** What happened, in order: 'PUT', then the tags. */
let order: string[];

beforeEach(() => {
  jest.clearAllMocks();
  api = initial();
  calls = [];
  order = [];
  failNext = null;
  (updateTag as jest.Mock).mockImplementation((tag: string) => void order.push(tag));
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    calls.push({ method, url, cache: init.cache, body });
    if (failNext === method) return { ok: false, status: 500, statusText: 'Server error' };
    if (method === 'PUT') {
      const refused = [body.kpis, body.readMe, body.projectLinks].includes(null);
      if (!Array.isArray(body.focusAreas) || refused) return { ok: false, status: 400, statusText: 'Bad' };
      const { contributingTeams = [], contributions = [], focusAreas, ...fields } = body;
      const removed = contributions.filter((c: any) => c.isDeleted).map((c: any) => c.uid);
      api = {
        ...api,
        ...fields,
        contributingTeams: api.contributingTeams.filter((t) => contributingTeams.some((c: any) => c.uid === t.uid)),
        contributions: api.contributions.filter((c) => !removed.includes(c.uid)),
        projectFocusAreas: focusAreas,
      };
      order.push('PUT');
    }
    return { ok: true, status: 200, json: async () => clone(api) };
  }) as never;
});

const openPage = async () => {
  const project = (await getProject('p1', {})).data?.formattedData;
  calls = [];
  render(
    <>
      <Description description={project.description} project={project} userHasEditRights user={{ uid: 'u1' }} />
      <AdditionalDetails project={project} userHasEditRights authToken="token" user={null} />
    </>,
  );
};

const saveDescription = async (text: string) => {
  const puts = calls.filter((c) => c.method === 'PUT').length;
  fireEvent.click(screen.getAllByRole('button', { name: /edit/i })[0]);
  fireEvent.change(screen.getByLabelText('editor'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Description updated successfully.'));
  expect(calls.filter((c) => c.method === 'PUT')).toHaveLength(puts + 1);
};
const saveReadme = async (text: string) => {
  const buttons = screen.getAllByRole('button', { name: /edit/i });
  fireEvent.click(buttons[buttons.length - 1]);
  fireEvent.change(await screen.findByLabelText('markdown editor'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Additional Details updated successfully.'));
};

const SAVES = [
  ['description', 'description', saveDescription],
  ['README', 'readMe', saveReadme],
] as const;

describe.each(SAVES)('a %s save on the project page', (_name, field, save) => {
  it('changes only that field, also when another tab saved since the page loaded', async () => {
    await openPage();
    api = {
      ...api,
      tagline: 'New tagline',
      kpis: [{ key: 'Users', value: '20' }],
      contributingTeams: [...api.contributingTeams, { uid: 't3', name: 'Newcomers', logo: { url: 'y' } }],
    };
    const before = clone(api);

    await save('New text');

    expect(api).toEqual({ ...before, [field]: 'New text' });
  });

  it('sends every existing contribution with its uid, so that none is added again', async () => {
    api = { ...api, contributions: [...api.contributions, { uid: 'c2', member: { uid: 'm2', name: 'Grace' } }] };
    await openPage();

    await save('New text');

    expect(calls.find((c) => c.method === 'PUT')?.body.contributions).toEqual([
      { memberUid: 'm1', uid: 'c1' },
      { memberUid: 'm2', uid: 'c2' },
    ]);
  });

  it('keeps the fields that are null, by leaving them out of the save', async () => {
    api = { ...api, kpis: null, projectLinks: null, contactEmail: null, logoUid: null };
    await openPage();
    // Cleared after the load: a page with no README shows no Edit button for it.
    api = { ...api, readMe: null };
    const before = clone(api);

    await save('New text');

    expect(api).toEqual({ ...before, [field]: 'New text' });
    const { body } = calls.find((c) => c.method === 'PUT')!;
    expect(Object.keys(body).filter((key) => body[key] === null)).toEqual([]);
  });

  it('reads the project past the browser cache and the API cache, which is keyed by URL', async () => {
    await openPage();
    await save('New text');

    const [read, write] = calls;
    expect(read).toMatchObject({ method: 'GET', cache: 'no-store' });
    expect(read.url).toMatch(/\/v1\/projects\/p1\?t=\d+$/);
    expect(write.method).toBe('PUT');
  });

  it('expires the cached project after the save', async () => {
    await openPage();
    await save('New text');

    expect(order).toEqual(['PUT', 'project-detail']);
  });
});

it('keeps both texts when the description and then the README are saved with no reload', async () => {
  await openPage();

  await saveDescription('New description');
  await saveReadme('New readme');

  expect(api).toEqual({ ...initial(), description: 'New description', readMe: 'New readme' });
});

describe.each(['GET', 'PUT'])('when the %s of a save fails', (method) => {
  it('says so for the description, writes nothing and expires nothing', async () => {
    await openPage();
    failNext = method;
    fireEvent.click(screen.getAllByRole('button', { name: /edit/i })[0]);
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'New text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Something went wrong. Please try again later.'));
    expect(toast.success).not.toHaveBeenCalled();
    expect(api).toEqual(initial());
    expect(order).toEqual([]);
    expect(calls.some((c) => c.method === 'PUT')).toBe(method === 'PUT');
  });

  it('says so for the README, writes nothing and expires nothing', async () => {
    await openPage();
    failNext = method;
    const buttons = screen.getAllByRole('button', { name: /edit/i });
    fireEvent.click(buttons[buttons.length - 1]);
    fireEvent.change(await screen.findByLabelText('markdown editor'), { target: { value: 'New text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Something went wrong. Please try again later.'));
    expect(toast.success).not.toHaveBeenCalled();
    expect(api).toEqual(initial());
    expect(order).toEqual([]);
  });
});

describe('the edit form', () => {
  const submitForm = async () => {
    const formatted = (await getProject('p1', {})).data?.formattedData;
    const project = { ...formatted, contributions: formatted.contributors };
    render(<AddEditProjectForm project={project} type="Edit" userInfo={{ uid: 'u1' }} />);
    fireEvent.change(screen.getByDisplayValue('Old tagline'), { target: { value: 'New tagline' } });
    fireEvent.submit(screen.getByTestId('add-edit-project-form'));
  };

  it('expires the cached project after the save and before it opens the project page', async () => {
    push.mockImplementation(() => order.push('push'));
    await submitForm();

    await waitFor(() => expect(push).toHaveBeenCalledWith('/projects/p1'));
    expect(api.tagline).toBe('New tagline');
    expect(order).toEqual(['PUT', 'project-detail', 'push']);
  });

  it('still counts as saved when the cache cannot be expired', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    (updateTag as jest.Mock).mockImplementation(() => {
      throw new Error('offline');
    });
    await submitForm();

    await waitFor(() => expect(push).toHaveBeenCalledWith('/projects/p1'));
    expect(toast.info).toHaveBeenCalledWith('Project updated successfully.');
    expect(toast.error).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('expires nothing when the save fails', async () => {
    await submitForm();
    failNext = 'PUT';
    // The first submit already went through; submit again against the failing API.
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    order = [];
    fireEvent.submit(screen.getByTestId('add-edit-project-form'));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(order).toEqual([]);
  });
});
