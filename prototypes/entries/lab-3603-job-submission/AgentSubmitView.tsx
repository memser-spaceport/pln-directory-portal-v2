'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/common/Button';

import { canSubmitFor, defaultTeamUid, eligibleTeams, teamFor, type MockViewer } from './access';
import type { SubmitValues } from './SubmitJobModal';
import s from './Lab3603.module.scss';

type Channel = 'agent' | 'mcp';
type Step = 'review' | 'receipt' | 'denied';

interface AgentSubmitViewProps {
  channel: Channel;
  viewer: MockViewer;
  ignorePrimary: boolean;
  onSubmit: (values: SubmitValues) => string;
  onOpenReview: (teamUid: string, jobUid: string) => void;
}

const DRAFT = {
  title: 'Mock Smart Contract Engineer',
  category: 'Engineering',
  description: 'Mock description from the request.',
};

/*
 * R5 and R6, mock only. The Agent and MCP call the same submission rules as the form:
 * the same four required fields, the same eligible teams, In review first.
 * Nothing calls a real agent, tool or API.
 */
export function AgentSubmitView({ channel, viewer, ignorePrimary, onSubmit, onOpenReview }: AgentSubmitViewProps) {
  const teams = eligibleTeams(viewer);
  const preset = defaultTeamUid(viewer, ignorePrimary);
  const [teamUid, setTeamUid] = useState<string>(preset ?? '');
  const [step, setStep] = useState<Step>('review');
  const [jobUid, setJobUid] = useState<string | null>(null);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setTeamUid(preset ?? '');
    setStep(teams.length === 0 ? 'denied' : 'review');
    setJobUid(null);
  }, [viewer.key, channel, preset, teams.length]);

  const confirm = () => {
    if (!teamUid || !canSubmitFor(viewer, teamUid)) {
      setStep('denied');
      return;
    }
    setJobUid(onSubmit({ teamUid, ...DRAFT }));
    setStep('receipt');
  };

  const teamName = teamUid ? teamFor(teamUid).name : null;
  const prompt = 'Post a job: Smart Contract Engineer, Engineering. Use the description in my note.';

  if (channel === 'mcp') {
    const request = {
      tool: 'submit_job (mock)',
      arguments: { team_uid: teamUid || null, title: DRAFT.title, category: DRAFT.category, description: DRAFT.description },
    };
    const response =
      step === 'denied'
        ? { error: 'FORBIDDEN', message: 'You can submit jobs only for teams where you are an approved member.' }
        : { job_uid: jobUid, status: 'IN_REVIEW', public: false, team_uid: teamUid };
    return (
      <div className={s.page}>
        <p className={s.reviewNote}>Mock LabOS MCP call from an external client. No tool exists yet.</p>
        <div className={s.chat}>
          <div className={s.chatMessage}>
            <span className={s.chatSender}>Client request (mock)</span>
            <pre className={s.code}>{JSON.stringify(request, null, 2)}</pre>
            {step === 'review' && (
              <>
                <p className={s.chatText}>
                  The client asks you to confirm the write. Optional fields stay empty.
                  {!teamUid && ' Pick a team first.'}
                </p>
                <TeamPicker teams={teams} value={teamUid} onChange={setTeamUid} />
                <div className={s.chatActions}>
                  <Button size="s" onClick={confirm} disabled={!teamUid}>
                    Confirm and submit
                  </Button>
                </div>
              </>
            )}
          </div>
          {step !== 'review' && (
            <div className={s.chatMessage}>
              <span className={s.chatSender}>LabOS MCP response (mock)</span>
              <pre className={s.code}>{JSON.stringify(response, null, 2)}</pre>
              {step === 'receipt' && jobUid && (
                <div className={s.chatActions}>
                  <Button size="s" style="border" variant="secondary" onClick={() => onOpenReview(teamUid, jobUid)}>
                    Open In review
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <p className={s.reviewNote}>Mock LabOS Agent chat. Nothing is sent.</p>
      <div className={s.chat}>
        <div className={`${s.chatMessage} ${s.chatMine}`}>
          <span className={s.chatSender}>You</span>
          <p className={s.chatText}>{prompt}</p>
        </div>
        {step === 'denied' ? (
          <div className={s.chatMessage}>
            <span className={s.chatSender}>LabOS Agent</span>
            <p className={s.chatText}>
              {viewer.signedIn
                ? 'You can submit jobs only for teams where you are an approved member. I did not submit anything.'
                : 'Sign in to submit a job. I did not submit anything.'}
            </p>
          </div>
        ) : (
          <div className={s.chatMessage}>
            <span className={s.chatSender}>LabOS Agent</span>
            <p className={s.chatText}>Check the job before I submit it for review:</p>
            <dl className={s.summary}>
              <dt>Team</dt>
              <dd>
                {step === 'review' ? (
                  <TeamPicker teams={teams} value={teamUid} onChange={setTeamUid} />
                ) : (
                  teamName
                )}
              </dd>
              <dt>Role title</dt>
              <dd>{DRAFT.title}</dd>
              <dt>Category</dt>
              <dd>{DRAFT.category}</dd>
              <dt>Description</dt>
              <dd>{DRAFT.description}</dd>
              <dt>Optional</dt>
              <dd className={s.muted}>Seniority, work mode, location and link: not set</dd>
            </dl>
            {step === 'review' && (
              <div className={s.chatActions}>
                <Button size="s" onClick={confirm} disabled={!teamUid}>
                  Submit for review
                </Button>
              </div>
            )}
          </div>
        )}
        {step === 'receipt' && jobUid && (
          <div className={s.chatMessage}>
            <span className={s.chatSender}>LabOS Agent</span>
            <p className={s.chatText}>
              Submitted for review. {DRAFT.title} is In review on the {teamName} page. The public board shows it after
              the PL team approves it.
            </p>
            <div className={s.chatActions}>
              <Button size="s" style="border" variant="secondary" onClick={() => onOpenReview(teamUid, jobUid)}>
                Open In review
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TeamPicker({
  teams,
  value,
  onChange,
}: {
  teams: { uid: string; name: string }[];
  value: string;
  onChange: (uid: string) => void;
}) {
  if (teams.length <= 1) return <span>{teams[0]?.name}</span>;
  return (
    <select className={s.nativeSelect} value={value} onChange={(event) => onChange(event.target.value)} aria-label="Team">
      <option value="">Select a team</option>
      {teams.map((team) => (
        <option key={team.uid} value={team.uid}>
          {team.name}
        </option>
      ))}
    </select>
  );
}
