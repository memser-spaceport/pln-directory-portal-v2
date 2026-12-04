'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

import { OwnProfileEvents } from './OwnProfileEvents';
import { SubmitEventMock } from './SubmitEventMock';
import { TeamEventsSection } from './TeamEventsSection';
import {
  SUBMIT_ENTRIES,
  VIEWERS,
  VIEWS,
  parseEntry,
  parseView,
  parseViewer,
  type SubmitEntry,
  type View,
  type Viewer,
} from './attendance';
import { MOCK_INITIAL_GOING, MOCK_SELF, MOCK_TEAM } from './mocks';
import s from './Lab3488.module.scss';

/**
 * LAB-3488 / LAB-3511 / LAB-3512 (Goal LAB-3173): events on a team profile and on the member's own profile.
 *
 * - LAB-3488: the team Events header has two separate doors. "Submit event" opens the submit form (a new event).
 *   "Add event" puts an existing event on the team profile.
 * - LAB-3511: team leads and LabOS admins pick an event, then check who from the team is going. The same
 *   checklist adds and removes. "Manage attendance" in a card's ⋯ menu opens it again.
 * - LAB-3512: signed in, the submit form starts with the member's host name, email and team (team is a proposed
 *   field). After Submit Event, one step offers attendance: team checklist from a team profile, "Are you going?"
 *   from the member's own profile.
 *
 * Everything is mocked: no API, events, auth or real people. The review band (dashed, "Prototype") is scaffolding.
 * URL state: ?view=team|profile|submit &viewer=lead|admin|member|signed-out &entry=team|profile &empty=1 &fail=1
 */
export default function Lab3488Prototype() {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>('team');
  const [viewer, setViewer] = useState<Viewer>('lead');
  const [entry, setEntry] = useState<SubmitEntry>('team');
  const [empty, setEmpty] = useState(false);
  const [fail, setFail] = useState(false);
  const [going, setGoing] = useState<Record<string, string[]>>(MOCK_INITIAL_GOING);
  const [submitKey, setSubmitKey] = useState(0);
  const failRef = useRef(false);

  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    setView(parseView(params.get('view')));
    setViewer(parseViewer(params.get('viewer')));
    setEntry(parseEntry(params.get('entry')));
    setEmpty(params.get('empty') === '1');
    setFail(params.get('fail') === '1');
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Keep the URL in step, so a copied link opens the same state.
  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams();
    params.set('view', view);
    if (view !== 'profile' && viewer !== 'lead') params.set('viewer', viewer);
    if (view === 'submit' && entry !== 'team') params.set('entry', entry);
    if (view === 'team' && empty) params.set('empty', '1');
    if (fail) params.set('fail', '1');
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [mounted, view, viewer, entry, empty, fail]);

  /** The mocked save. With "Fail the next save" on, it rejects once, then the switch turns off. */
  const onSave = useCallback(async (eventUid: string, nextGoing: string[]) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (failRef.current) {
      failRef.current = false;
      setFail(false);
      throw new Error('Prototype: failed save');
    }
    setGoing((current) => ({ ...current, [eventUid]: nextGoing }));
  }, []);

  if (!mounted) return <div className={s.root} />;

  const openSubmit = (from: SubmitEntry) => {
    setEntry(from);
    setSubmitKey((key) => key + 1);
    setView('submit');
  };

  const radio = <T extends string>(label: string, options: [T, string][], value: T, onPick: (v: T) => void) => (
    <div className={s.protoGroup} role="radiogroup" aria-label={label}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          className={clsx(s.protoOption, { [s.protoOptionActive]: value === key })}
          onClick={() => onPick(key)}
        >
          {text}
        </button>
      ))}
    </div>
  );

  return (
    <div className={s.root}>
      <div className={s.protoBar}>
        <span className={s.protoTag}>Prototype</span>
        {radio('View', VIEWS, view, setView)}
        {view !== 'profile' && radio('Viewer', VIEWERS, viewer, setViewer)}
        {view === 'submit' && radio('Opened from', SUBMIT_ENTRIES, entry, setEntry)}
        {view === 'team' && (
          <label className={s.protoCheck}>
            <input type="checkbox" checked={empty} onChange={(e) => setEmpty(e.target.checked)} />
            No team events
          </label>
        )}
        <label className={s.protoCheck}>
          <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} />
          Fail the next save
        </label>
        {view === 'profile' && <span className={s.protoNote}>Signed in as {MOCK_SELF.name}</span>}
      </div>

      {view === 'team' && (
        <div className={s.page}>
          <h1 className={s.teamName}>{MOCK_TEAM.name}</h1>
          <TeamEventsSection
            viewer={viewer}
            going={going}
            empty={empty}
            onSave={onSave}
            onSubmitEvent={() => openSubmit('team')}
          />
        </div>
      )}
      {view === 'profile' && (
        <div className={s.page}>
          <h1 className={s.teamName}>{MOCK_SELF.name}</h1>
          <OwnProfileEvents going={going} onSubmitEvent={() => openSubmit('profile')} />
        </div>
      )}
      {view === 'submit' && (
        <SubmitEventMock
          key={`${viewer}-${entry}-${submitKey}`}
          viewer={viewer}
          entry={entry}
          onSave={onSave}
          onRestart={() => setSubmitKey((key) => key + 1)}
        />
      )}
    </div>
  );
}
