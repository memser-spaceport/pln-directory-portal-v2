'use client';

/**
 * group-office-hours — talks a member hosts on Zoom or X Spaces, shown on
 * their LabOS profile.
 *
 * Reuse map:
 *   - The page: member-profile's `MemberProfilePage`, whole, with its review
 *     band (Office hours, Viewer). Its new `groupSessions` slot adds one
 *     option to the "Meet <name>" card (visitor) and to the "Office hours"
 *     card (Maya on her own profile).
 *   - The option chrome: profile-shared `ActionsAreaOption` (grey inset,
 *     title + lede + press), the same as the 1:1 office hours beside it.
 *   - Date tile: home-refactor's `.dateTile`, as on the profile's event tiles.
 *   - Presses: DS `Button` border/neutral; "Live": DS `Badge` success.
 *   - Editor: gantry/deals standard modal (`Modal` + SubmitDealModal chrome)
 *     with `FormField` / `FormSelect` / `FormTextArea`; delete through
 *     core `ConfirmDialog`.
 *
 * Defaults agreed 2026-12-21: one-off and repeating sessions; a join link,
 * no RSVP; profile only (no Events page, no Home rail); the link goes to
 * signed-in members, a signed-out visitor sees topic and time.
 */

import { useState } from 'react';
import clsx from 'clsx';

import { MemberProfilePage } from '../member-profile/MemberProfilePrototype';
import mp from '../member-profile/MemberProfile.module.scss';
import { GroupSessionsOption } from './GroupSessions';
import { SessionEditorModal } from './SessionEditorModal';
import { PAST_SESSIONS, UPCOMING_SESSIONS, type GroupSession } from './mocks';

type Signed = 'in' | 'out';
type SessionsState = 'some' | 'none';

export default function GroupOfficeHoursPrototype() {
  const [upcoming, setUpcoming] = useState<GroupSession[]>(UPCOMING_SESSIONS);
  const [signed, setSigned] = useState<Signed>('in');
  const [live, setLive] = useState(false);
  const [sessionsState, setSessionsState] = useState<SessionsState>('some');
  const [editing, setEditing] = useState<GroupSession | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const shown = sessionsState === 'some' ? upcoming : [];
  const past = sessionsState === 'some' ? PAST_SESSIONS : [];
  const sorted = [...shown].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const liveId = live && sorted[0] ? sorted[0].id : null;

  const openEditor = (session: GroupSession | null) => {
    setEditing(session);
    setEditorOpen(true);
  };

  const save = (session: GroupSession) => {
    setSessionsState('some');
    setUpcoming((list) =>
      list.some((x) => x.id === session.id) ? list.map((x) => (x.id === session.id ? session : x)) : [...list, session],
    );
    setEditorOpen(false);
  };

  const remove = (id: string) => {
    setUpcoming((list) => list.filter((x) => x.id !== id));
    setEditorOpen(false);
  };

  const band = (
    <>
      <Switch
        label="Group sessions"
        value={sessionsState}
        options={[
          ['some', 'Two coming up'],
          ['none', 'None yet'],
        ]}
        onChange={setSessionsState}
      />
      <Switch
        label="First session"
        value={live ? 'live' : 'later'}
        options={[
          ['later', 'Upcoming'],
          ['live', 'Live now'],
        ]}
        onChange={(v) => setLive(v === 'live')}
      />
      <Switch
        label="Visitor (sessions only)"
        value={signed}
        options={[
          ['in', 'Signed in'],
          ['out', 'Signed out'],
        ]}
        onChange={setSigned}
      />
    </>
  );

  return (
    <>
      <MemberProfilePage
        askAi="header"
        reviewBandExtra={band}
        groupSessions={({ ownView }) => (
          <GroupSessionsOption
            seat={ownView ? 'owner' : signed === 'out' ? 'signed-out' : 'member'}
            firstName="Maya"
            upcoming={sorted}
            past={past}
            liveId={liveId}
            onAdd={() => openEditor(null)}
            onEdit={(session) => openEditor(session)}
          />
        )}
      />
      <SessionEditorModal
        open={editorOpen}
        session={editing}
        onClose={() => setEditorOpen(false)}
        onSave={save}
        onDelete={remove}
      />
    </>
  );
}

function Switch<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className={mp.demoSwitchGroup}>
      <span className={mp.demoSwitchLabel}>{label}</span>
      <div className={mp.demoSwitchRow}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            className={clsx(mp.demoSwitchBtn, { [mp.active]: v === value })}
            onClick={() => onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
