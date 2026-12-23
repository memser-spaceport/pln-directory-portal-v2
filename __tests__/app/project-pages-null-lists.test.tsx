/**
 * LAB-3773: a project whose lists are null in the API opens, on the project page and on the edit page. Only the network
 * and the page's surroundings are faked, so the real formatting runs.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: () => mockCookies() }));
jest.mock('@/services/common.service', () => ({ getFocusAreas: async () => ({ data: [] }) }));
jest.mock('@/services/teams.service', () => ({
  getAllTeams: async () => ({ data: { formattedData: [] } }),
  getTeamsForProject: jest.fn(),
}));
jest.mock('@/services/members.service', () => ({ getMembersForProjectForm: jest.fn() }));
jest.mock('@/analytics/project.analytics', () => ({
  useProjectAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
jest.mock('@/components/ui/BackButton', () => ({ BackButton: () => null }));
jest.mock('@/components/core/MemberSignalViewTracker', () => ({ MemberSignalViewTracker: () => null }));
jest.mock('@/components/ui/RichTextEditor/RichTextEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('md-editor-rt', () => ({ MdEditor: () => null, MdPreview: () => null }));

import ProjectDetails from '@/app/projects/[id]/page';
import EditProject from '@/app/projects/update/[id]/page';

const apiProject = {
  uid: 'p1',
  name: 'Lab Tool',
  tagline: 'Maps permissions.',
  description: '<p>Long.</p>',
  contactEmail: 'tool@example.com',
  maintainingTeamUid: 't1',
  maintainingTeam: { uid: 't1', name: 'Makers', logo: null },
  kpis: [{ key: 'Users', value: '10' }],
  projectLinks: [{ name: 'Site', url: 'https://example.com' }],
  tags: ['AI'],
  contributingTeams: [{ uid: 't2', name: 'Helpers', logo: null }],
  contributions: [{ uid: 'c1', member: { uid: 'm1', name: 'Ada', image: null, teamMemberRoles: [] } }],
};
const NULL_LISTS = { kpis: null, projectLinks: null, tags: null, contributingTeams: null, contributions: null };

const serve = (project: Record<string, unknown>) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => project }) as never;
};
const props = { params: Promise.resolve({ id: 'p1' }) };
const openProject = async () => render(await ProjectDetails(props));
const openEdit = async () => render(await EditProject(props));

beforeEach(() => {
  mockCookies.mockResolvedValue({ isLoggedIn: false, userInfo: {}, authToken: '' });
});

describe('project page', () => {
  it('shows every section when the lists have values', async () => {
    serve(apiProject);
    await openProject();

    expect(screen.getByText('KPIs')).toBeInTheDocument();
    expect(screen.getByText('Links')).toBeInTheDocument();
    expect(screen.getByText('Contributors')).toBeInTheDocument();
    expect(screen.getAllByText('Helpers').length).toBeGreaterThan(0);
  });

  it.each([
    ['kpis', 'KPIs'],
    ['projectLinks', 'Links'],
    ['contributions', 'Contributors'],
  ])('opens without its section when %s is null', async (field, title) => {
    serve({ ...apiProject, [field]: null });
    await openProject();

    expect(screen.getAllByText('Lab Tool').length).toBeGreaterThan(0);
    expect(screen.queryByText(title)).not.toBeInTheDocument();
  });

  it.each(['tags', 'contributingTeams'])('looks the same for null and empty %s', async (field) => {
    serve({ ...apiProject, [field]: [] });
    const empty = await openProject();
    const emptyHtml = empty.container.innerHTML;
    empty.unmount();

    serve({ ...apiProject, [field]: null });
    const { container } = await openProject();

    expect(screen.getAllByText('Makers').length).toBeGreaterThan(0);
    expect(container.innerHTML).toBe(emptyHtml);
  });
});

describe('edit page', () => {
  it.each([
    ['null KPIs', { kpis: null }],
    ['every list null', NULL_LISTS],
  ])('shows the saved project details with %s', async (_name, lists) => {
    mockCookies.mockResolvedValue({
      isLoggedIn: true,
      userInfo: { uid: 'm9', email: 'viewer@example.com' },
      authToken: 't',
    });
    serve({ ...apiProject, ...lists });
    await openEdit();

    expect(screen.getByDisplayValue('Lab Tool')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Maps permissions.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('tool@example.com')).toBeInTheDocument();
  });
});
