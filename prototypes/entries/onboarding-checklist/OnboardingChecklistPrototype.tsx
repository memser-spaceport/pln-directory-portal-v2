'use client';

/**
 * onboarding-checklist (2026-12-07): a "Get started" guide with ticks for a new member, on the signed-in
 * Home with the LabOS Agent. The design and its rules are in GetStartedGuide's doc comment.
 *
 * Reuse map:
 *   - Home + Agent | Feedback drawer: the `agent` entry's HomePage, through its optional `host` prop
 *     (rail slot, feed slot, send / open the agent, hear sends and follows). Not forked.
 *   - The guide's card + title: production NewsRail `.railCard` / `.railTitle` (the rail's own modules).
 *   - Press: DS Button fill primary xs; ✕ / check / chevron: DS CloseIcon, CheckIcon, ChevronDownIcon.
 *   - Review band: newsfeed-v0's switch chrome, as every Home entry uses it.
 * Mobbin references: Langdock's sidebar Get started (ticks + count + bar), Searchable / Navan (one open
 * row with one press), WRITER (an agent-led checklist), HoneyBook / Adaline (green bar = done).
 *
 * Viewer: a new member (Jordan Reyes, Driftwood Labs, not a lead). Review switch: ?progress=halfway|done.
 */

import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { AiMarkOverride } from '@/prototypes/components/AiSearchIcon/AiSearchIcon';

import feed from '../newsfeed/Newsfeed.module.scss';
import v0 from '../newsfeed-v0/NewsfeedV0.module.scss';
import hv from '../home-v2-agent-dock/HomeV2Prototype.module.scss';
import { HomePage, type HomeHost } from '../agent/AgentPrototype';
import type { SendRequest } from '../agent/AgentDrawer';
import { AgentMark } from '../agent/AgentMark';
import { buildCatalog, type AgentItem } from '../agent/items';

import { GetStartedGuide } from './GetStartedGuide';
import { isNewsQuestion, PROGRESS_START, TASKS, ticksFromSend, weekNewsReply, type Task, type TaskId } from './mocks';
import s from './OnboardingChecklist.module.scss';

type Progress = keyof typeof PROGRESS_START;

const PROGRESS_OPTIONS: { value: Progress; label: string; note: string }[] = [
  {
    value: 'new',
    label: 'New member',
    note: 'Default. First visit: nothing done, the first task open. Each task ticks when you do it, from the guide or anywhere else.',
  },
  { value: 'halfway', label: 'Halfway', note: 'Met the agent and followed a team. News is the open task.' },
  { value: 'done', label: 'All done', note: 'Every task ticked: the guide says so, and ✕ puts it away.' },
];

export default function OnboardingChecklistPrototype() {
  /* Prototype routes server-render: read the clock only after mount. */
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get('progress');
  const progress: Progress = raw === 'halfway' || raw === 'done' ? raw : 'new';

  const catalog = useMemo(() => (now ? buildCatalog(now) : []), [now]);
  /* Switching progress (or pressing Show again) starts the guide over from that point. */
  const [run, setRun] = useState(0);

  if (!now) return <div className={hv.mountShell} />;

  const setProgress = (v: Progress) => {
    const next = new URLSearchParams(searchParams.toString());
    if (v === 'new') next.delete('progress');
    else next.set('progress', v);
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    setRun((n) => n + 1);
  };

  return (
    <AiMarkOverride.Provider value={renderAgentMark}>
      <Onboarding
        key={`${progress}-${run}`}
        now={now}
        catalog={catalog}
        progress={progress}
        onProgress={setProgress}
        onReplay={() => setRun((n) => n + 1)}
      />
    </AiMarkOverride.Provider>
  );
}

const renderAgentMark = ({ size, className }: { size?: number; className?: string }) => (
  <AgentMark size={size} className={className} />
);

function Onboarding({
  now,
  catalog,
  progress,
  onProgress,
  onReplay,
}: {
  now: Date;
  catalog: AgentItem[];
  progress: Progress;
  onProgress: (v: Progress) => void;
  onReplay: () => void;
}) {
  const [done, setDone] = useState<Set<TaskId>>(() => new Set(PROGRESS_START[progress]));
  const tick = (ids: TaskId[]) =>
    setDone((prev) => (ids.every((id) => prev.has(id)) ? prev : new Set([...prev, ...ids])));
  const [dismissed, setDismissed] = useState(false);

  const [send, setSend] = useState<SendRequest | null>(null);
  const [openSeq, setOpenSeq] = useState(0);

  /* "Show teams": scroll to the rail module and ring it briefly, so the eye lands on it. */
  const pointTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pointTimer.current), []);
  const pointAt = (selector: string) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add(s.pointAt);
    window.clearTimeout(pointTimer.current);
    pointTimer.current = window.setTimeout(() => el.classList.remove(s.pointAt), 1800);
  };

  const onAction = (task: Task) => {
    const a = task.action;
    if (a.kind === 'open') setOpenSeq((n) => n + 1);
    else if (a.kind === 'send') setSend((cur) => ({ seq: (cur?.seq ?? 0) + 1, text: a.text }));
    else pointAt(a.selector);
  };

  const guide = (className: string) =>
    dismissed ? null : (
      <GetStartedGuide
        tasks={TASKS}
        done={done}
        onAction={onAction}
        onDismiss={() => setDismissed(true)}
        className={className}
      />
    );

  const host: HomeHost = {
    railTop: guide(s.inRail),
    feedTop: guide(s.aboveFeed),
    send,
    openSeq,
    pageReply: (text) => (isNewsQuestion(text) ? weekNewsReply(now) : null),
    onAgentSend: (text, reading) => tick(ticksFromSend(text, reading)),
    onFollowChange: (_uid, following) => following && tick(['follow']),
  };

  const option = PROGRESS_OPTIONS.find((o) => o.value === progress)!;
  const reviewBand = (
    <div className={feed.reviewBand}>
      <div className={feed.reviewRow}>
        <div className={v0.switchBar}>
          <span className={v0.switchLabel}>Progress</span>
          <div className={clsx(v0.switch, hv.reviewSwitch)} role="tablist" aria-label="Progress">
            {PROGRESS_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="tab"
                aria-selected={progress === o.value}
                className={clsx(v0.switchBtn, progress === o.value && v0.switchBtnActive)}
                onClick={() => onProgress(o.value)}
              >
                {o.label}
              </button>
            ))}
          </div>
          <span className={clsx(v0.switchNote, feed.reviewNote)}>
            {dismissed ? (
              <>
                Guide hidden.{' '}
                <button type="button" className={s.replay} onClick={onReplay}>
                  Show it again
                </button>
              </>
            ) : (
              option.note
            )}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <HomePage
      now={now}
      viewerKey="member"
      catalog={catalog}
      askAi
      openOnArrival={false}
      pageRead
      handoffFails={false}
      reviewBand={reviewBand}
      host={host}
    />
  );
}
