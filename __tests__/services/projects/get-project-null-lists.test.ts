/**
 * @jest-environment node
 *
 * LAB-3773: the API can return null for a project's lists (`kpis` and `projectLinks` are nullable columns). The project
 * and edit pages read the formatted project, and formatting threw on a null list, so the whole project became null.
 */
import { getProject } from '@/services/projects.service';

const apiProject = {
  uid: 'p1',
  name: 'Lab Tool',
  tagline: 'Maps permissions.',
  kpis: [{ key: 'Users', value: '10' }],
  projectLinks: [{ name: 'Site', url: 'https://example.com' }],
  tags: ['AI'],
  contributingTeams: [{ uid: 't2', name: 'Helpers', logo: null }],
  contributions: [{ uid: 'c1', member: { uid: 'm1', name: 'Ada', image: null, teamMemberRoles: [] } }],
};

const load = async (project: Record<string, unknown>) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => project }) as never;
  return (await getProject('p1', {})).data?.formattedData;
};

describe('a project with a null list', () => {
  it.each([
    ['kpis', 'kpis'],
    ['projectLinks', 'projectLinks'],
    ['tags', 'tags'],
    ['contributingTeams', 'contributingTeams'],
    ['contributions', 'contributors'],
  ])('reads null and missing %s as an empty list and keeps the rest', async (field, formattedField) => {
    const full = await load(apiProject);
    expect(full[formattedField]).toHaveLength(1);

    const { [field]: _left, ...withoutField } = apiProject as Record<string, unknown>;
    for (const project of [{ ...apiProject, [field]: null }, withoutField]) {
      const formatted = await load(project);
      expect(formatted).toEqual({
        ...full,
        [formattedField]: [],
        ...(field === 'kpis' ? { KPIs: [] } : {}),
      });
    }
  });
});
