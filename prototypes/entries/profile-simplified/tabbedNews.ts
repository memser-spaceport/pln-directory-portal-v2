import { MOCK_NEWS, NEWS_LIKES, NEWS_VIEWS } from '../team-profile/mocks';
import type { NewsItemWithPost } from '../news-shared/teamPosts';

/**
 * News for the Tabs version of the team profile. The shared team mocks are all
 * from June 2026, so grouping by year needs older stories: they are added here,
 * not in the shared file, because every other version counts that one.
 */
const older = (
  uid: string,
  eventType: NewsItemWithPost['eventType'],
  day: string,
  title: string,
  summary: string,
): NewsItemWithPost => ({
  uid,
  teamUid: 'protocol-labs',
  teamName: 'Protocol Labs',
  teamLogoUrl: null,
  eventType,
  eventDate: `${day}T12:00:00.000Z`,
  title,
  summary,
  sourceUrl: 'https://protocol.ai/blog',
  sourceDomain: 'protocol.ai',
  tags: [],
  focusAreas: [],
  subFocusAreas: [],
  createdAt: `${day}T12:00:00.000Z`,
  discussion: { count: 0, latestTopicUrl: null },
});

const OLDER_NEWS: NewsItemWithPost[] = [
  older(
    'news-2025-1',
    'LAUNCH',
    '2025-11-12',
    'Retrieval testing toolkit released for storage providers',
    'The open-source toolkit lets storage providers measure retrieval speed and success from several regions before they take on a new client.',
  ),
  older(
    'news-2025-2',
    'PARTNERSHIP',
    '2025-09-03',
    'University research labs join a shared verifiable compute programme',
    'Four labs will share hardware, datasets and results on verifiable compute, with the first joint papers planned for the following spring.',
  ),
  older(
    'news-2025-3',
    'FUNDING',
    '2025-05-20',
    'New grant round opens for libp2p maintainers',
    'The round supports maintainers of the Go, Rust and JavaScript implementations for twelve months, with a focus on interoperability tests.',
  ),
  older(
    'news-2024-1',
    'MILESTONE',
    '2024-10-08',
    'IPFS implementations pass a shared conformance suite',
    'Every actively maintained implementation now runs against the same set of gateway and content-routing tests.',
  ),
  older(
    'news-2024-2',
    'LAUNCH',
    '2024-04-16',
    'Developer documentation relaunched with runnable examples',
    'Guides for storing, pinning and retrieving data can now be run and edited in the browser.',
  ),
];

/** Newest first, whatever order the sources were written in. */
export const TEAM_NEWS: NewsItemWithPost[] = [...MOCK_NEWS, ...OLDER_NEWS].sort((a, b) =>
  b.eventDate.localeCompare(a.eventDate),
);

export const newsViews: Record<string, number> = {
  ...NEWS_VIEWS,
  'news-2025-1': 540,
  'news-2025-2': 312,
  'news-2025-3': 890,
  'news-2024-1': 276,
  'news-2024-2': 158,
};

export const newsLikes: Record<string, number> = {
  ...NEWS_LIKES,
  'news-2025-1': 6,
  'news-2025-2': 0,
  'news-2025-3': 14,
  'news-2024-1': 4,
  'news-2024-2': 1,
};
