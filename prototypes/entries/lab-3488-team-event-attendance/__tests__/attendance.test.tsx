/**
 * Checks for the LAB-3488 / LAB-3511 / LAB-3512 prototype.
 *
 * The repo's jest config ignores prototypes/, so run these with:
 *   npx jest --coverage=false --testPathIgnorePatterns /node_modules/ \
 *     prototypes/entries/lab-3488-team-event-attendance
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { isTeamLeaderOrAdmin } from '@/components/page/team-details/utils/isTeamLeaderOrAdmin';

import {
  SAVE_ERROR_TEXT,
  canManageTeamEvents,
  diffGoing,
  hasChanges,
  hostDefaults,
  parseEntry,
  parseView,
  parseViewer,
  pickerRows,
  savedText,
  userInfoFor,
} from '../attendance';
import { MOCK_ADMIN, MOCK_EVENTS, MOCK_INITIAL_GOING, MOCK_SELF, MOCK_TEAM, MOCK_TEAM_MEMBERS } from '../mocks';
import { SubmitEventMock } from '../SubmitEventMock';
import { WhoIsGoingStep } from '../WhoIsGoingStep';

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));

describe('URL state', () => {
  it('falls back to the team lead on the team profile', () => {
    expect(parseView(null)).toBe('team');
    expect(parseView('nope')).toBe('team');
    expect(parseViewer('x')).toBe('lead');
    expect(parseEntry(null)).toBe('team');
    expect(parseView('submit')).toBe('submit');
    expect(parseViewer('signed-out')).toBe('signed-out');
    expect(parseEntry('profile')).toBe('profile');
  });
});

describe('who can manage team events (production isTeamLeaderOrAdmin)', () => {
  it('lets the team lead and a LabOS admin manage, and no one else', () => {
    expect(canManageTeamEvents('lead')).toBe(true);
    expect(canManageTeamEvents('admin')).toBe(true);
    expect(canManageTeamEvents('member')).toBe(false);
    expect(canManageTeamEvents('signed-out')).toBe(false);
  });

  it('matches the production gate for each viewer', () => {
    for (const viewer of ['lead', 'admin', 'member', 'signed-out'] as const) {
      expect(canManageTeamEvents(viewer)).toBe(isTeamLeaderOrAdmin(userInfoFor(viewer), MOCK_TEAM.id));
    }
  });

  it('does not let a lead manage a different team', () => {
    expect(canManageTeamEvents('lead', 'team-other')).toBe(false);
  });
});

describe('Add event picker rows', () => {
  const teamEvents = new Set(Object.keys(MOCK_INITIAL_GOING));

  it('hides the events already on the team profile', () => {
    const rows = pickerRows(MOCK_EVENTS, teamEvents, '');
    expect(rows.map((event) => event.uid)).not.toContain('ev-storage-summit');
    expect(rows).toHaveLength(MOCK_EVENTS.length - teamEvents.size);
  });

  it('filters by name or city, without case', () => {
    const rows = pickerRows(MOCK_EVENTS, new Set(), 'BREAKFAST');
    expect(rows.map((event) => event.uid)).toEqual(['ev-founders-breakfast']);
    expect(pickerRows(MOCK_EVENTS, new Set(), 'zzz')).toEqual([]);
  });
});

describe('save diff and toast', () => {
  it('counts added and removed members', () => {
    expect(diffGoing(['a', 'b'], ['b', 'c'])).toEqual({ added: ['c'], removed: ['a'] });
    expect(hasChanges(['a'], ['a'])).toBe(false);
    expect(hasChanges(['a'], [])).toBe(true);
  });

  it('names what changed', () => {
    expect(savedText('Demo Night', [], ['a', 'b'])).toBe('Added 2 people to Demo Night.');
    expect(savedText('Demo Night', ['a'], [])).toBe('Removed 1 person from Demo Night.');
    expect(savedText('Demo Night', ['a'], ['b'])).toBe('Added 1 person and removed 1 person on Demo Night.');
  });
});

describe('host defaults (LAB-3512 R1/R2)', () => {
  it("fills the signed-in member's name, email and own team", () => {
    expect(hostDefaults('member')).toEqual({
      hostName: MOCK_SELF.name,
      hostEmail: MOCK_SELF.email,
      hostTeam: MOCK_TEAM.name,
    });
    expect(hostDefaults('lead')?.hostTeam).toBe(MOCK_TEAM.name);
  });

  it('keeps Host team empty for an admin with no team, from a team profile and from their own profile', () => {
    for (const entry of ['team', 'profile'] as const) {
      render(<SubmitEventMock viewer="admin" entry={entry} onSave={jest.fn()} onRestart={jest.fn()} />);
      expect(screen.getByLabelText('Host team')).toHaveValue('');
      expect(screen.getByLabelText('Host name')).toHaveValue(MOCK_ADMIN.name);
      cleanup();
    }
    expect(hostDefaults('admin')?.hostTeam).toBe('');
  });

  it("shows the member's team under a visible Host team label", () => {
    render(<SubmitEventMock viewer="member" entry="team" onSave={jest.fn()} onRestart={jest.fn()} />);
    expect(screen.getByText('Host team')).toBeVisible();
    expect(screen.getByLabelText('Host team')).toHaveValue(MOCK_TEAM.name);
  });

  it('gives no defaults when signed out (the page asks to sign in)', () => {
    expect(hostDefaults('signed-out')).toBeNull();
    render(<SubmitEventMock viewer="signed-out" entry="team" onSave={jest.fn()} onRestart={jest.fn()} />);
    expect(screen.getByText('Sign in to submit an event.')).toBeInTheDocument();
  });
});

describe('WhoIsGoingStep', () => {
  const event = MOCK_EVENTS[0];
  const going = MOCK_INITIAL_GOING[event.uid];

  const renderStep = (onSave: (next: string[]) => Promise<void>, extra: Partial<{ suggested: string[] }> = {}) =>
    render(
      <WhoIsGoingStep
        teamName={MOCK_TEAM.name}
        event={event}
        members={MOCK_TEAM_MEMBERS}
        going={going}
        viewerUid={MOCK_TEAM_MEMBERS[0].uid}
        secondaryLabel="Cancel"
        primaryLabel="Save"
        onSecondary={jest.fn()}
        onClose={jest.fn()}
        onSave={onSave}
        {...extra}
      />,
    );

  it('pre-checks the members going and labels the viewer', () => {
    renderStep(jest.fn());
    expect(screen.getByRole('heading', { name: `Who from ${MOCK_TEAM.name} is going?` })).toBeInTheDocument();
    expect(screen.getByLabelText(`${MOCK_TEAM_MEMBERS[0].name} (you)`)).toBeChecked();
    expect(screen.getByLabelText(MOCK_TEAM_MEMBERS[3].name)).not.toBeChecked();
  });

  it('keeps Save off until something changes', () => {
    renderStep(jest.fn());
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.click(screen.getByText(MOCK_TEAM_MEMBERS[3].name));
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('removes a member when their box is unchecked', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    renderStep(onSave);
    fireEvent.click(screen.getByText(MOCK_TEAM_MEMBERS[1].name));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(onSave).toHaveBeenCalledWith(going.filter((uid) => uid !== MOCK_TEAM_MEMBERS[1].uid));
  });

  it('keeps the selection and shows the error when the save fails', async () => {
    const onSave = jest.fn().mockRejectedValue(new Error('fail'));
    renderStep(onSave);
    fireEvent.click(screen.getByText(MOCK_TEAM_MEMBERS[3].name));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent(SAVE_ERROR_TEXT);
    expect(screen.getByLabelText(MOCK_TEAM_MEMBERS[3].name)).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('pre-checks a suggested member, so the submitter can add themselves in one press', () => {
    renderStep(jest.fn(), { suggested: [MOCK_TEAM_MEMBERS[3].uid] });
    expect(screen.getByLabelText(MOCK_TEAM_MEMBERS[3].name)).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});
