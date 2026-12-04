import { getTeamEventAttendance, saveTeamEventAttendance } from '@/services/events/team-event-attendance.service';

const mockFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: (...args: unknown[]) => mockFetch(...args) }));

const URL = `${process.env.DIRECTORY_API_URL}/v1/teams/team-1/events/ev-9/attendance`;

describe('team event attendance service (LAB-3488)', () => {
  beforeEach(() => mockFetch.mockReset());

  it('reads who from the team is going, with the token', async () => {
    const body = {
      members: [{ uid: 'm2', name: 'Molly Mackinlay', imageUrl: null }],
      memberUids: ['m2'],
      lockedUids: [],
    };
    mockFetch.mockResolvedValue({ ok: true, json: async () => body });

    await expect(getTeamEventAttendance({ teamUid: 'team-1', eventUid: 'ev-9' })).resolves.toEqual(body);
    expect(mockFetch).toHaveBeenCalledWith(URL, { method: 'GET', cache: 'no-store' }, true);
  });

  it('puts the full list of members going, with the token', async () => {
    const saved = { memberUids: ['m2', 'm3'], added: ['m3'], removed: [] };
    mockFetch.mockResolvedValue({ ok: true, json: async () => saved });

    await expect(
      saveTeamEventAttendance({ teamUid: 'team-1', eventUid: 'ev-9', memberUids: ['m2', 'm3'] }),
    ).resolves.toEqual(saved);
    expect(mockFetch).toHaveBeenCalledWith(
      URL,
      {
        method: 'PUT',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberUids: ['m2', 'm3'] }),
      },
      true,
    );
  });

  it.each([
    ['read', () => getTeamEventAttendance({ teamUid: 'team-1', eventUid: 'ev-9' })],
    ['save', () => saveTeamEventAttendance({ teamUid: 'team-1', eventUid: 'ev-9', memberUids: [] })],
  ])('a failed %s throws', async (_, call) => {
    mockFetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({}) });

    await expect(call()).rejects.toThrow('(403)');
  });
});
