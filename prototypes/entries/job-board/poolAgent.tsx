'use client';

/**
 * **The agent on the candidate pool** (2026-12-21). A lead on a candidate's page opens the LabOS agent with
 * that person in context ("Ask the agent", beside Reach out) and asks about them. The agent reads the
 * profile and the CV; production needs the backend to give the agent the CV text, which it can't read today.
 *
 * Scripted, like every agent entry (no model): `candidateReply` answers the page's own prompts before the
 * agent's script. The drafted message never sends itself: "Use in Reach out" opens the Reach out modal with
 * the text filled in, and the lead presses Send.
 */

import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/common/Button';

import type { AgentBlock, AgentBlockContext, AgentReply } from '../home-v2-b/agentScript';
import agentCss from '../home-v2-b/AgentPanel.module.scss';
import { AgentDrawer } from '../agent/AgentDrawer';
import { buildCatalog, PAGES, type AgentItem } from '../agent/items';
import { VIEWERS, type Prompt } from '../agent/script';

import type { PoolCandidate } from './candidatePool';
import { cvSummaryFor } from './cvSummaries';

const first = (c: PoolCandidate) => c.name.split(' ')[0];

/** The page the agent reads while a candidate is open. */
export const candidatePage = (c: PoolCandidate): AgentItem => ({
  id: `page-${c.id}`,
  kind: 'page',
  page: 'profile',
  label: c.name,
  meta: 'Candidate',
  path: `/jobs/candidates?open=${c.id}`,
});

/* The prompts' lines, in one place so the chips and the replies can't drift. */
const askLine = (c: PoolCandidate) => `What should I ask ${first(c)} on a first call?`;
/** First prompt since 2026-12-22 (Polina: "smth about skills in candidate's CV"); the call question moved to a follow-up. */
const skillsLine = (c: PoolCandidate) => `What are ${first(c)}’s key skills, based on the CV?`;
const draftLine = (c: PoolCandidate) => `Draft a message to ${first(c)}`;
const aboutLine = (c: PoolCandidate) => `Summarize ${first(c)}’s CV`;

/**
 * What the agent offers about the open candidate, and only that (2026-12-22, Polina: "show only Yuki's
 * prompts"): no team-lead prompts (intros, team news) beside them, and no blue "primary" card, since
 * three questions about one person don't need one picked out.
 */
export function candidatePrompts(c: PoolCandidate): Prompt[] {
  const hasCv = !!cvSummaryFor(c.id);
  return [
    ...(hasCv ? [{ text: skillsLine(c), topic: 'profile' as const, noTopic: true }] : []),
    { text: draftLine(c), topic: 'profile', noTopic: true },
    ...(hasCv ? [{ text: aboutLine(c), topic: 'profile' as const, noTopic: true }] : []),
  ];
}

/** The empty state's greeting while a candidate is in context, in place of the viewer's "Hi Maya…". */
export const candidateGreeting = (c: PoolCandidate) => ({
  greeting: `Ask me about ${first(c)}`,
  intro: cvSummaryFor(c.id)
    ? `I’ve read ${first(c)}’s profile and CV. I can pull out the key skills from the CV, sum it up, or draft a first message.`
    : `I’ve read ${first(c)}’s profile. There’s no CV, so I can draft a first message from what the profile says.`,
});

/* ---------- The Reach out hand-off ---------- */

const REACH_OUT_EVENT = 'pool-agent-reach-out';
type ReachOutDetail = { id: string; message: string };

/** The candidate page listens: open Reach out for this person with the agent's draft in the box. */
export function useAgentReachOut(onReachOut: (detail: ReachOutDetail) => void) {
  useEffect(() => {
    const on = (e: Event) => onReachOut((e as CustomEvent<ReachOutDetail>).detail);
    window.addEventListener(REACH_OUT_EVENT, on);
    return () => window.removeEventListener(REACH_OUT_EVENT, on);
  }, [onReachOut]);
}

function MessageDraft({ c, message }: { c: PoolCandidate; message: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={agentCss.draft}>
      <div className={agentCss.draftBody}>
        <strong className={agentCss.draftTitle}>Message to {c.name}</strong>
        <p className={agentCss.draftText}>{message}</p>
      </div>
      <div className={agentCss.actions}>
        <Button
          size="xs"
          style="fill"
          variant="primary"
          onClick={() =>
            window.dispatchEvent(new CustomEvent(REACH_OUT_EVENT, { detail: { id: c.id, message } }))
          }
        >
          Use in Reach out
        </Button>
        <Button
          size="xs"
          style="border"
          variant="neutral"
          onClick={() => {
            void navigator.clipboard?.writeText(message);
            setCopied(true);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </div>
  );
}

const custom = (render: (ctx: AgentBlockContext) => React.ReactNode): AgentBlock => ({ kind: 'custom', render });

/* ---------- Replies ---------- */

export function candidateReply(c: PoolCandidate, viewerTeam: string) {
  const summary = cvSummaryFor(c.id);
  const name = first(c);
  const reading = summary ? [`Read ${c.name}’s profile`, `Read ${name}’s CV`] : [`Read ${c.name}’s profile`];

  return (text: string): AgentReply | null => {
    const t = text.trim().toLowerCase();

    if (summary && (t === aboutLine(c).toLowerCase() || t === `tell me about ${c.name}`.toLowerCase()))
      return {
        steps: reading,
        blocks: [
          { kind: 'text', text: `From ${name}’s CV:` },
          ...summary.points.map((p): AgentBlock => ({ kind: 'text', text: `• ${p}` })),
          {
            kind: 'suggest',
            prompts: [
              { text: askLine(c), topic: 'profile', noTopic: true },
              { text: draftLine(c), topic: 'profile', noTopic: true },
            ],
          },
        ],
      };

    /* Key skills: the CV's one-line summary, then each skill with where the CV shows it. Only skills the
       CV backs (cvText mentions them); the rest of the profile's tags aren't claimed as CV facts. */
    if (summary && t === skillsLine(c).toLowerCase()) {
      const cv = (c.cvText ?? '').toLowerCase();
      const backed = c.skills.filter((sk) => cv.includes(sk.toLowerCase()));
      const skills = backed.length ? backed : c.skills;
      return {
        steps: reading,
        blocks: [
          { kind: 'text', text: summary.brief },
          { kind: 'text', text: `Key skills in ${name}’s CV:` },
          ...skills.map((sk): AgentBlock => ({ kind: 'text', text: `• ${sk}` })),
          {
            kind: 'suggest',
            prompts: [
              { text: askLine(c), topic: 'profile', noTopic: true },
              { text: draftLine(c), topic: 'profile', noTopic: true },
            ],
          },
        ],
      };
    }

    if (summary && t === askLine(c).toLowerCase())
      return {
        steps: reading,
        blocks: [
          { kind: 'text', text: `Two things from ${name}’s CV worth asking about:` },
          ...summary.questions.map((q, i): AgentBlock => ({ kind: 'text', text: `${i + 1}. ${q}` })),
          { kind: 'suggest', prompts: [{ text: draftLine(c), topic: 'profile', noTopic: true }] },
        ],
      };

    if (t === draftLine(c).toLowerCase()) {
      const opener = summary ? `I saw on your CV that you ${summary.hook}, and I’d like to tell you about what we’re building.` : `I saw your profile and I’d like to tell you about what we’re building.`;
      const message = `Hi ${name}, I lead hiring at ${viewerTeam}. ${opener} Would you have 20 minutes for a call next week?`;
      return {
        steps: reading,
        blocks: [
          { kind: 'text', text: `Here’s a short first message.` },
          custom(() => <MessageDraft c={c} message={message} />),
        ],
      };
    }

    return null;
  };
}

/* ---------- The door ---------- */

const OPEN_EVENT = 'pool-agent-open';

/** "Ask the agent" on a candidate: the board opens the agent reading that person's page. */
export const openPoolAgent = (id: string) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { id } }));

/** The board's side: which candidate the agent was last asked about, and a seq so a second press counts. */
export function usePoolAgentOpen() {
  const [ask, setAsk] = useState<{ id: string; seq: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const { id } = (e as CustomEvent<{ id: string }>).detail;
      setAsk((cur) => ({ id, seq: (cur?.seq ?? 0) + 1 }));
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);
  return [ask, setAsk] as const;
}

/* ---------- The drawer on the Candidates pages ---------- */

const VIEWER = VIEWERS.founder;

/**
 * The LabOS agent on the board's Candidates pages: the corner door, and the drawer reading the open
 * candidate (or the board, on the list). One chat per candidate, as production keeps one per context, so
 * the drawer is keyed on the page it reads. "Ask the agent" opens it with the candidate's prompts first.
 */
export function PoolAgentHost({ open }: { open: PoolCandidate | null }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const catalog = useMemo(() => (now ? buildCatalog(now) : []), [now]);
  const [ask, setAsk] = usePoolAgentOpen();

  /* Stepping to another person drops a pending ask, so their drawer doesn't open by itself. */
  useEffect(() => {
    if (ask && ask.id !== open?.id) setAsk(null);
  }, [open?.id, ask, setAsk]);

  const pageReply = useMemo(() => (open ? candidateReply(open, VIEWER.team) : undefined), [open]);
  if (!now) return null;

  const page = open ? candidatePage(open) : PAGES.jobs;
  return (
    <AgentDrawer
      key={page.id}
      page={page}
      viewer={VIEWER}
      recentPages={[PAGES.home, PAGES.jobs]}
      catalog={catalog}
      pagePrompts={open ? candidatePrompts(open) : []}
      pageOnly={open ? candidateGreeting(open) : undefined}
      /* 2026-12-22 (Polina): no Agent | Feedback switcher on the candidate agent. */
      noTabs
      pageReply={pageReply}
      openSeq={ask && open && ask.id === open.id ? ask.seq : 0}
    />
  );
}
