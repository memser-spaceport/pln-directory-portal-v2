'use client';

import { useState } from 'react';

import { GroupSessionsOption } from '../group-office-hours/GroupSessions';
import { SessionEditorModal } from '../group-office-hours/SessionEditorModal';
import { PAST_SESSIONS, UPCOMING_SESSIONS, type GroupSession } from '../group-office-hours/mocks';

/**
 * Group sessions in "Version: Tabs": the `group-office-hours` rows and editor,
 * as a card of their own on Overview. In the current page they are an option
 * inside the Meet card; here that card is the narrow Office hours card on the
 * right, which on a phone comes after everything else, too late for something
 * with a date. A visitor sees no card when nothing is coming up.
 */
export function GroupSessionsCard({ firstName, isOwner }: { firstName: string; isOwner: boolean }) {
  const [upcoming, setUpcoming] = useState<GroupSession[]>(UPCOMING_SESSIONS);
  const [editing, setEditing] = useState<GroupSession | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const openEditor = (session: GroupSession | null) => {
    setEditing(session);
    setEditorOpen(true);
  };
  const save = (session: GroupSession) => {
    setUpcoming((list) =>
      list.some((x) => x.id === session.id) ? list.map((x) => (x.id === session.id ? session : x)) : [...list, session],
    );
    setEditorOpen(false);
  };
  const remove = (id: string) => {
    setUpcoming((list) => list.filter((x) => x.id !== id));
    setEditorOpen(false);
  };

  return (
    <>
      <GroupSessionsOption
        ownCard
        seat={isOwner ? 'owner' : 'member'}
        firstName={firstName}
        upcoming={[...upcoming].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))}
        past={PAST_SESSIONS}
        liveId={null}
        onAdd={() => openEditor(null)}
        onEdit={openEditor}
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
