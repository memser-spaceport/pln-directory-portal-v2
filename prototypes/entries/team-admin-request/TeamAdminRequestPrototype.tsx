'use client';

import { useEffect, useState } from 'react';
import { clsx } from 'clsx';

import { FollowToast } from '../follow-shared/FollowToast';
import { parseViewer, reviewerLine } from './access';
import { AccessMessages } from './AccessMessages';
import { VIEWERS, type Viewer } from './mocks';
import { TeamPage, type RequestState } from './TeamPage';
import s from './TeamAdminRequest.module.scss';

/** The request state each review-band viewer starts from, so every view has something to show. */
function requestFor(viewer: Viewer): RequestState {
  if (viewer === 'member') return 'none';
  if (viewer === 'approved') return 'approved';
  return 'pending';
}

/**
 * Team edit access request (Anuj, 2026-12-28).
 *
 * There is no Team Lead (Polina, 2026-12-29): a team has members and team admins. A member presses
 * any Edit and is told who can edit and who approves (standup 2026-12-28), then asks for edit
 * access. A team admin or a Directory admin reviews the request above Members. A team admin can
 * also make someone else one with no request, in Edit Team Member and Add New.
 *
 * Mock data only: no API, notifications, events or auth.
 * URL state: ?viewer=member|pending|approved|team-admin|directory-admin &admin=none &view=messages
 */
export default function TeamAdminRequestPrototype() {
  const [mounted, setMounted] = useState(false);
  const [viewer, setViewer] = useState<Viewer>('member');
  const [teamHasAdmin, setTeamHasAdmin] = useState(true);
  const [request, setRequest] = useState<RequestState>('none');
  const [toast, setToast] = useState(false);
  const [view, setView] = useState<'page' | 'messages'>('page');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = parseViewer(params.get('viewer'));
    /* eslint-disable react-hooks/set-state-in-effect */
    setViewer(v);
    setRequest(requestFor(v));
    setTeamHasAdmin(params.get('admin') !== 'none');
    setView(params.get('view') === 'messages' ? 'messages' : 'page');
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams();
    if (viewer !== 'member') params.set('viewer', viewer);
    if (!teamHasAdmin) params.set('admin', 'none');
    if (view === 'messages') params.set('view', view);
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [mounted, viewer, teamHasAdmin, view]);

  if (!mounted) return <div className={s.root} />;

  const pickViewer = (v: Viewer) => {
    setViewer(v);
    setRequest(requestFor(v));
  };

  /* The modal's button sends it: nothing to fill in. */
  const sendRequest = () => {
    setToast(true);
    setTimeout(() => setToast(false), 4000);
    setViewer('pending');
    setRequest('pending');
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

  // With no admin on the team, the "Team admin" view does not exist.
  const viewers = teamHasAdmin ? VIEWERS : VIEWERS.filter(([v]) => v !== 'team-admin');

  return (
    <div className={s.root}>
      <div className={s.protoBar}>
        <span className={s.protoTag}>Prototype</span>
        {radio(
          'View',
          [
            ['page', 'Team page'],
            ['messages', 'Emails and notifications'],
          ],
          view,
          setView,
        )}
        {view === 'page' && radio('Viewer', viewers, viewer, pickViewer)}
        {radio(
          'Team admin',
          [
            ['yes', 'Team has an admin'],
            ['no', 'No admin'],
          ],
          teamHasAdmin ? 'yes' : 'no',
          (v) => {
            setTeamHasAdmin(v === 'yes');
            if (v === 'no' && viewer === 'team-admin') pickViewer('directory-admin');
          },
        )}
      </div>

      {view === 'messages' ? (
        <AccessMessages teamHasAdmin={teamHasAdmin} />
      ) : (
        <TeamPage
          key={`${viewer}-${teamHasAdmin}`}
          viewer={viewer}
          teamHasAdmin={teamHasAdmin}
          request={request}
          onRequest={sendRequest}
          onRequestChange={setRequest}
        />
      )}

      {toast && <FollowToast>Request sent. {reviewerLine(teamHasAdmin)}</FollowToast>}
    </div>
  );
}
