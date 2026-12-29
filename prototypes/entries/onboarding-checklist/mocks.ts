import type { AgentReply } from '../home-v2-b/agentScript';
import { WEEK_ROWS, weekNewsItem } from '../home-refactor-b/mocks';
import type { AgentItem } from '../agent/items';
import { VIEWERS } from '../agent/script';

export type TaskId = 'agent' | 'news' | 'follow' | 'profile' | 'teamNews';

/** The guide's viewer: a new member who isn't their team's lead, so team news goes to the lead to post. */
const VIEWER = VIEWERS.member;

/** What a row's press does: open the agent, open it already asked, or point at a part of Home. */
export type TaskAction = { kind: 'open' } | { kind: 'send'; text: string } | { kind: 'scroll'; selector: string };

export type Task = {
  id: TaskId;
  title: string;
  /** One sentence: what doing it gets you. */
  body: string;
  cta: string;
  action: TaskAction;
};

/** Order = the order a new member meets them: the agent first, because two of the others go through it;
 *  Follow before news (user, 2026-12-07), so the news they catch up on already includes their teams. */
export const TASKS: Task[] = [
  {
    id: 'agent',
    title: 'Meet your agent',
    body: 'It reads the page you’re on and can catch you up, update your profile or draft a forum post.',
    cta: 'Open the agent',
    action: { kind: 'open' },
  },
  {
    id: 'follow',
    title: 'Follow a team',
    body: 'Pick the teams whose news you want to keep up with.',
    cta: 'Show teams',
    action: { kind: 'scroll', selector: 'section[aria-label="Teams to follow"]' },
  },
  {
    id: 'news',
    title: 'Catch up on this week’s news',
    body: 'Ask the agent for a summary, or press Ask AI on any story.',
    cta: 'Ask for a summary',
    action: { kind: 'send', text: 'What happened in the network this week?' },
  },
  {
    id: 'profile',
    title: 'Keep your profile up to date',
    body: 'Tell the agent what changed, and it drafts the edit for you to apply.',
    cta: 'Ask the agent',
    action: { kind: 'send', text: 'Help me keep my profile up to date' },
  },
  /* Last: it's the one task that adds to the network rather than setting the member up in it. */
  {
    id: 'teamNews',
    title: 'Post team news',
    body: `Tell the agent what ${VIEWER.team} shipped and it writes the post. ${VIEWER.teamAdmin}, your team admin, publishes it.`,
    cta: 'Ask the agent',
    action: { kind: 'send', text: 'Help me post our team news' },
  },
];

/* ---------- Ticks: each task ticks when the member does the thing, however they got there ---------- */

const NEWS_RE = /\b(news|this week|happened|catch (me )?up|what'?s new|updates?)\b/i;
/** The answer to "what should change?", not the ask itself: "Help me keep my profile…" leaves it open. */
/** Same as the agent script's TEAM_NEWS_RE (not exported there). */
const TEAM_NEWS_RE = /\b(team news|news post|post (our |team |the )?news|share news|publish news)\b/i;
const PROFILE_CHANGE_RE =/\b(i moved|i'?m now|i am now|my (role|title|location|bio|skills?|team) (is|changed|to))\b/i;

/** Which tasks a message to the agent completes. */
export function ticksFromSend(text: string, reading: AgentItem[]): TaskId[] {
  const ids: TaskId[] = ['agent'];
  /* "Post our team news" is writing news, not catching up on it. */
  const postingNews = TEAM_NEWS_RE.test(text);
  if ((NEWS_RE.test(text) && !postingNews) || reading.some((r) => r.kind === 'news')) ids.push('news');
  if (PROFILE_CHANGE_RE.test(text)) ids.push('profile');
  /* The agent's own team-news trigger: it drafts the post straight away, so asking is doing. */
  if (TEAM_NEWS_RE.test(text)) ids.push('teamNews');
  return ids;
}

/* ---------- The agent's answer to "what happened this week" ---------- */

export function isNewsQuestion(text: string) {
  return NEWS_RE.test(text) && !TEAM_NEWS_RE.test(text) && !/\bpost\b/i.test(text);
}

/** Three stories from Home's own week, newest first: the agent reads the page the member is on. */
export function weekNewsReply(now: Date): AgentReply {
  const stories = WEEK_ROWS.news
    .filter((r) => r.newsUid)
    .slice(0, 3)
    .map((r) => weekNewsItem(r.newsUid!, now));
  return {
    steps: ['Read this week’s network updates', 'Picked the stories with the most activity'],
    blocks: [
      { kind: 'text', text: `${stories.length} things stood out in the network this week:` },
      ...stories.map((st) => ({
        kind: 'text' as const,
        text: `${st.teamName}: ${st.title}.${st.summary ? ` ${firstSentence(st.summary)}` : ''}`,
      })),
      {
        kind: 'text',
        text: 'Press Ask AI on any of them in the feed and I’ll go deeper on that story.',
      },
    ],
  };
}

const firstSentence = (s: string) => {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
};

/** Review band starting points. */
export const PROGRESS_START: Record<'new' | 'halfway' | 'done', TaskId[]> = {
  new: [],
  halfway: ['agent', 'follow'],
  done: ['agent', 'news', 'follow', 'profile', 'teamNews'],
};
