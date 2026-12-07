import { customFetch } from '@/utils/fetch-wrapper';

import type {
  SavedTeamEventAttendance,
  SaveTeamEventAttendanceInput,
  TeamEventAttendance,
  TeamEventAttendanceTarget,
} from './team-event-attendance.types';

export async function getTeamEventAttendance(target: TeamEventAttendanceTarget): Promise<TeamEventAttendance> {
  const response: Response | undefined = await customFetch(
    teamEventAttendanceUrl(target),
    { method: 'GET', cache: 'no-store' },
    true,
  );
  if (!response?.ok) {
    throw new Error(`Failed to load who is going${response ? ` (${response.status})` : ''}`);
  }
  return (await response.json()) as TeamEventAttendance;
}

export async function saveTeamEventAttendance(input: SaveTeamEventAttendanceInput): Promise<SavedTeamEventAttendance> {
  const { teamUid, eventUid, memberUids } = input;
  const response: Response | undefined = await customFetch(
    teamEventAttendanceUrl({ teamUid, eventUid }),
    {
      method: 'PUT',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberUids }),
    },
    true,
  );
  if (!response?.ok) {
    throw new Error(`Failed to save who is going${response ? ` (${response.status})` : ''}`);
  }
  return (await response.json()) as SavedTeamEventAttendance;
}

function teamEventAttendanceUrl(target: TeamEventAttendanceTarget) {
  const { teamUid, eventUid } = target;
  return `${process.env.DIRECTORY_API_URL}/v1/teams/${encodeURIComponent(teamUid)}/events/${encodeURIComponent(eventUid)}/attendance`;
}
