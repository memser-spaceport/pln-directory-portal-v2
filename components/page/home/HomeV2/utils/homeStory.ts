import type { ITeamNewsItem } from '@/types/team-news.types';

/**
 * The fields the signed-out Home's stories send to the client (LAB-3591): what This week's rows, the story modal
 * (`NewsDetailItem`, `contentHtml` included) and their analytics read. The API's other fields (`focusAreas`,
 * `subFocusAreas`, `createdAt`, `discussion`, `isFollowed`, `editorialRank`, and `sources`, which no type names) are
 * read only on the server, by `pickThisWeek`, or not at all.
 */
const HOME_STORY_FIELDS = [
  'uid',
  'teamUid',
  'teamName',
  'teamLogoUrl',
  'eventType',
  'eventDate',
  'title',
  'summary',
  'contentHtml',
  'sourceUrl',
  'sourceDomain',
  'sourceUrls',
  'tags',
  'imageUrl',
  'image',
  'isTeamPosted',
  'viewCount',
  'upvoteCount',
  'viewerHasUpvoted',
] as const satisfies readonly (keyof ITeamNewsItem)[];

export type HomeStory = Pick<ITeamNewsItem, (typeof HOME_STORY_FIELDS)[number]>;

/** One story trimmed to `HOME_STORY_FIELDS`, on the server. A field the item leaves out stays out. */
export function toHomeStory(item: ITeamNewsItem): HomeStory {
  const story: Partial<Record<keyof HomeStory, unknown>> = {};
  for (const field of HOME_STORY_FIELDS) {
    if (field in item) story[field] = item[field];
  }
  return story as HomeStory;
}
