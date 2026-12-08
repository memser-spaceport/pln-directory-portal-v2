// A researcher's events and forum activity, built from their own mock record.
// Fictional. The forum shapes are the ones production's PostCard / CommentCard
// read (as member-profile/activityMocks.ts does), so the cards are imported, not re-created.

import type { Topic } from '@/services/forum/hooks/useForumPosts';
import type { ForumComment } from '@/components/page/member-details/ForumActivity/hooks/useUserForumComments';

import { DISCUSSED_TOPICS, MOCK_TODAY, RESEARCH_EVENTS, type ResearchEvent, type Researcher } from './mocks';

const DAY = 864e5;
const TODAY = Date.UTC(...(MOCK_TODAY.split('-').map(Number).map((n, i) => (i === 1 ? n - 1 : n)) as [number, number, number]));

/** A small stable number per researcher, so the same person always gets the same activity. */
function seed(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** The research events in their focus area. Everyone in an area is going to at least its first one. */
export function eventsGoing(r: Researcher): ResearchEvent[] {
  const inArea = RESEARCH_EVENTS.filter((e) => e.focus === r.focus);
  return seed(r.id) % 3 === 0 ? inArea : inArea.slice(0, 1);
}

function forumUser(r: Researcher) {
  const slug = r.id.replace(/-/g, '');
  return {
    uid: seed(r.id) % 10000,
    username: slug,
    displayname: r.name,
    // Empty falls back to production's default avatar, as the member profile mocks do.
    picture: r.photo ?? '',
    userslug: slug,
    status: 'online',
    'icon:bgColor': '#1b4dff',
    'icon:text': r.name.charAt(0),
    isLocal: true,
  };
}

/** Two threads they started: one on their current research, one asking about their first topic. */
export function forumPosts(r: Researcher): Topic[] {
  const n = seed(r.id);
  const user = forumUser(r);
  return [
    {
      tid: 3000 + (n % 900),
      cid: 4,
      titleRaw: r.current.title,
      content: r.current.summary,
      timestamp: TODAY - (2 + (n % 9)) * DAY,
      viewcount: 120 + (n % 400),
      votes: 4 + (n % 30),
      postcount: 3 + (n % 12),
      user,
    },
    {
      tid: 2000 + (n % 900),
      cid: 4,
      titleRaw: `Reading list: ${r.topics[0]} in 2026`,
      content: `The papers and talks on ${r.topics[0].toLowerCase()} I keep coming back to, with a line on why each one matters. Add yours below.`,
      timestamp: TODAY - (20 + (n % 30)) * DAY,
      viewcount: 300 + (n % 600),
      votes: 10 + (n % 25),
      postcount: 6 + (n % 15),
      user,
    },
  ] as unknown as Topic[];
}

/** Replies on this month's discussed threads in their focus area, else the top one. */
export function forumComments(r: Researcher): ForumComment[] {
  const n = seed(r.id);
  const user = forumUser(r);
  const threads = DISCUSSED_TOPICS.filter((t) => t.focus === r.focus);
  const pick = threads.length ? threads : DISCUSSED_TOPICS.slice(0, 1);
  return pick.map((t, i) => ({
    pid: 90000 + (n % 5000) + i,
    tid: 4000 + i,
    content: `From our side: ${r.current.title.charAt(0).toLowerCase()}${r.current.title.slice(1)} touches this directly. Happy to share numbers if it helps the thread.`,
    timestamp: TODAY - (1 + i * 3 + (n % 4)) * DAY,
    votes: 2 + ((n >> i) % 12),
    replies: 1 + ((n >> (i + 2)) % 6),
    user,
    topic: { tid: 4000 + i, titleRaw: t.latest.title },
    category: { cid: 4 },
  })) as unknown as ForumComment[];
}
