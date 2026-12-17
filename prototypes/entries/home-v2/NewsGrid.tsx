'use client';

import clsx from 'clsx';
import { useMemo, useRef, useState } from 'react';

import type { ITeamNewsItem, TeamNewsEventType } from '@/types/team-news.types';
import { formatTimeAgo } from '@/utils/formatTimeAgo';
import { Button } from '@/components/common/Button';
import { FollowButton } from '@/components/ui/FollowButton';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
import { SearchInput } from '@/components/common/filters/SearchInput';
import { NewsSearch } from '@/components/page/home/TeamNews/components/NewsSearch';
import { getTeamLogoFallback } from '@/components/page/home/TeamNews/utils/getTeamLogoFallback';
import { getEventTypeConfig } from '@/components/page/home/TeamNews/utils/getEventTypeConfig';
import { SORT_OPTIONS, type TeamNewsSort } from '@/components/page/home/TeamNews/utils/sortTeamNewsClusters';

import nc from '@/components/page/home/TeamNews/components/NewsCard/NewsCard.module.scss';
import tn from '@/components/page/home/TeamNews/TeamNews.module.scss';
import sortCss from '@/components/common/filters/SortDropdown/SortDropdown.module.scss';
import { CommentCount, LikeButton, ViewCount } from '../newsfeed-v0/FeedActions';
import { TopicTags } from '../newsfeed-v0/TopicTags';
import { VIDEO_BY_UID, viewsFor } from '../newsfeed-v0/mocks';
import { NewsImage, VideoThumb } from '../newsfeed-v0/NewsVideo';
import fb from '../follow-shared/FollowButton.module.scss';
import v0 from '../newsfeed-v0/NewsfeedV0.module.scss';
import nf from '../newsfeed/Newsfeed.module.scss';
import { FOR_YOU_UIDS, IMAGE_BY_UID } from './mocks';
import local from './HomeV2Prototype.module.scss';

const ALL = 'all';
const FOR_YOU = 'forYou';
/** The trimmed chip row the week feed uses, minus Discussions: this page holds news only. */
const ROW: { id: string; label: string }[] = [
  { id: FOR_YOU, label: 'For You' },
  { id: ALL, label: 'All' },
  { id: 'FUNDING', label: 'Funding' },
  { id: 'LAUNCH', label: 'Launch' },
  { id: 'ANNOUNCEMENT', label: 'Announcement' },
];

/* The week feed's query rule: production's matchesTeamNewsQuery fields, a leading "#" dropped. */
const normalizeQuery = (q: string) => q.trim().toLowerCase().replace(/^#+/, '');

/**
 * "See all news": a page of news only (no forum threads), in a 2-column grid
 * from tablet up, 1 on phones. Each card is a transcription of
 * production `NewsCard`'s default (boxed) variant, the card production's Home
 * grid draws (`.card`, `.head`, `.headline`, `.summary` clamped to three lines,
 * `.metaLine` with the event dot + label, source and time; classes imported),
 * simplified: no store, analytics, share menu or source popover. Hashtags are
 * the feed's (TopicTags links, production's tag vocabulary) and scope the grid
 * the same way the week feed does. Under the hashtags, each card carries its
 * media at full card width: the story's image (IMAGE_BY_UID), or its video
 * poster, which opens the story already playing. Media and meta line sit on the
 * card's floor, so a row's images line up whatever the text above holds.
 *
 * The filter bar is the week feed's: For You · All · Funding · Launch ·
 * Announcement with counts, empty chips hidden, the active chip resets on a
 * second press; Sort by on the right.
 *
 * Search is production's (NewsSearch beside the title, SearchInput as the
 * full-width row on phones), held open: on the page for the whole archive,
 * finding a story is a main task, not a tucked-away icon. It matches team,
 * headline, summary and tags, and narrows on top of the pill and hashtags.
 */
export function NewsGrid({
  stories,
  likeCount,
  isLiked,
  commentCount,
  followedTeams,
  onOpen,
  onLike,
  onFollow,
  homeHref,
  onPersonalize,
  layout = 'front',
}: {
  stories: ITeamNewsItem[];
  likeCount: (uid: string) => number;
  isLiked: (uid: string) => boolean;
  commentCount: (uid: string) => number;
  followedTeams: Set<string>;
  onOpen: (story: ITeamNewsItem, playVideo?: boolean) => void;
  /** Signed out, these are the sign-up ask. */
  onLike: (uid: string) => void;
  onFollow: (teamUid: string) => void;
  homeHref: string;
  /** Signed out: no For You pill (nothing of the visitor to pick from); a sign-up ask to personalize sits under the filters instead. */
  onPersonalize?: () => void;
  /** Review band "Layout": the front-page bands (default) or the two-column grid. */
  layout?: 'front' | 'grid';
}) {
  const [cat, setCat] = useState(ALL);
  const [sort, setSort] = useState<TeamNewsSort>('latest');
  /* Selected hashtags, stacked as on Home's feed: a story must carry all of them. */
  const [topics, setTopics] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);
  const toggleTopic = (tag: string) =>
    setTopics((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const matches = (s: ITeamNewsItem, c: string) =>
    c === ALL || (c === FOR_YOU ? FOR_YOU_UIDS.includes(s.uid) : s.eventType === (c as TeamNewsEventType));
  const q = normalizeQuery(query);
  const hasQuery = (s: ITeamNewsItem) =>
    !q ||
    s.title.toLowerCase().includes(q) ||
    s.teamName.toLowerCase().includes(q) ||
    (s.summary ?? '').toLowerCase().includes(q) ||
    s.tags.some((t) => t.toLowerCase().includes(q));
  const scoped = stories.filter((s) => topics.every((t) => s.tags.includes(t)) && hasQuery(s));

  /* "Narrow by": the commonest other tags in scope that would actually narrow it. */
  const freq = new Map<string, number>();
  if (topics.length)
    scoped.forEach((s) => s.tags.forEach((t) => !topics.includes(t) && freq.set(t, (freq.get(t) ?? 0) + 1)));
  const relatedTags = Array.from(freq.entries())
    .filter(([, n]) => n < scoped.length)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t]) => t);

  const pills = useMemo(
    () =>
      ROW.filter((p) => !(onPersonalize && p.id === FOR_YOU)).map((p) => ({ ...p, count: scoped.filter((s) => matches(s, p.id)).length })).filter(
        (p) => p.id === ALL || p.count > 0,
      ),
    // `matches` is pure over its arguments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scoped],
  );
  const activeCat = pills.some((p) => p.id === cat) ? cat : ALL;

  const visible = scoped
    .filter((s) => matches(s, activeCat))
    .sort((a, b) => {
      if (sort === 'popular') return likeCount(b.uid) - likeCount(a.uid);
      if (sort === 'following') {
        const d = Number(!followedTeams.has(a.teamUid)) - Number(!followedTeams.has(b.teamUid));
        if (d) return d;
      }
      return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime();
    });

  /*
   * News-portal packing (2026-12-10). In the 2-column grid a story with no media sat
   * beside one with an image and stretched to its height, leaving a tall empty card.
   * Now a story with media takes a cell; stories without media pair up, two to a
   * cell, stacked. A text story joins the open text cell only if that cell is at
   * most two cells back, so nothing moves more than about a row out of date order. A text
   * story left alone keeps its own height (newsGridSolo) instead of stretching.
   */
  const hasMedia = (s: ITeamNewsItem) => Boolean(VIDEO_BY_UID[s.uid] || IMAGE_BY_UID[s.uid]);
  const cells: ITeamNewsItem[][] = [];
  let openText = -1;
  visible.forEach((s) => {
    if (hasMedia(s)) {
      cells.push([s]);
    } else if (openText >= 0 && cells.length - openText <= 3) {
      cells[openText].push(s);
      openText = -1;
    } else {
      openText = cells.push([s]) - 1;
    }
  });

  const renderCard = (item: ITeamNewsItem, lead = false) => {
    const { label, dotClassName } = getEventTypeConfig(item.eventType);
    const following = followedTeams.has(item.teamUid);
    const video = VIDEO_BY_UID[item.uid];
    const image = IMAGE_BY_UID[item.uid];
    const text = (
      <>
        <div className={nc.head}>
          {item.teamLogoUrl ? (
            <img className={nc.logo} src={item.teamLogoUrl} alt="" loading="lazy" />
          ) : (
            <div className={nc.logoFallback}>{getTeamLogoFallback(item.teamName)}</div>
          )}
          <span className={nc.teamName}>{item.teamName}</span>
          <FollowButton
            following={following}
            onClick={(e) => {
              e.stopPropagation();
              onFollow(item.teamUid);
            }}
            name={item.teamName}
            size="compact"
          />
        </div>
        <h3 className={clsx(nc.headline, local.newsGridHeadline, lead && local.frontLeadHeadline)}>{item.title}</h3>
        {item.summary && (
          <p className={clsx(nc.summary, local.newsGridSummary, lead && local.frontLeadSummary)}>{item.summary}</p>
        )}
        <TopicTags tags={item.tags} onSelect={toggleTopic} active={topics.length ? topics : undefined} />
      </>
    );
    const media = (video || image) && (
      <div className={clsx(local.newsGridMedia, lead && local.frontLeadMedia)}>
        {video ? (
          <VideoThumb video={video} title={item.title} onPlay={() => onOpen(item, true)} />
        ) : (
          image && <NewsImage src={image} variant="wide" />
        )}
      </div>
    );
    const meta = (
      <div className={clsx(nc.metaLine, local.newsGridMeta)}>
        <div className={nc.meta}>
          <span className={nc.eventType}>
            <span className={clsx(nc.eventDot, dotClassName)} aria-hidden="true" />
            <span className={nc.eventLabel}>{label}</span>
          </span>
          <span className={nc.sep} aria-hidden="true" />
          <span className={nc.time}>{formatTimeAgo(item.eventDate)}</span>
        </div>
        <span className={nc.actions} onClick={(e) => e.stopPropagation()}>
          <ViewCount count={viewsFor(item.uid)} compact />
          <LikeButton count={likeCount(item.uid)} liked={isLiked(item.uid)} onToggle={() => onLike(item.uid)} />
          <CommentCount count={commentCount(item.uid)} onClick={() => onOpen(item)} />
        </span>
      </div>
    );
    return (
      <div
        role="button"
        aria-haspopup="dialog"
        tabIndex={0}
        className={clsx(nc.card, local.newsGridCard, lead && local.frontLeadCard)}
        onClick={() => onOpen(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(item);
          }
        }}
      >
        {lead ? (
          /* The lead: the text column on one side, the media filling the other, so the
             image takes up whatever height the stories beside it need. */
          <>
            <div className={local.frontLeadText}>
              {text}
              {meta}
            </div>
            {media}
          </>
        ) : (
          <>
            {text}
            {media}
            {meta}
          </>
        )}
      </div>
    );
  };

  /* A story in a headline list: team, headline, its description and the meta line
     (NYT's and Mural's side columns carry the dek too); the hashtags wait for the story
     itself. The whole item opens the story; Like and Comment stay pressable on top of it. */
  const renderHeadline = (item: ITeamNewsItem) => {
    const { label, dotClassName } = getEventTypeConfig(item.eventType);
    return (
      <li key={item.uid}>
        <div
          role="button"
          aria-haspopup="dialog"
          tabIndex={0}
          className={local.frontListItem}
          onClick={() => onOpen(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen(item);
            }
          }}
        >
          <div className={clsx(nc.head, local.frontListHead)}>
            {item.teamLogoUrl ? (
              <img className={nc.logo} src={item.teamLogoUrl} alt="" loading="lazy" />
            ) : (
              <div className={nc.logoFallback}>{getTeamLogoFallback(item.teamName)}</div>
            )}
            <span className={nc.teamName}>{item.teamName}</span>
          </div>
          <h3 className={clsx(nc.headline, nc.headlineCompact, local.frontListHeadline)}>{item.title}</h3>
          {item.summary && <p className={clsx(nc.summary, local.frontListSummary)}>{item.summary}</p>}
          <div className={clsx(nc.metaLine, local.frontListMeta)}>
            <div className={nc.meta}>
              <span className={nc.eventType}>
                <span className={clsx(nc.eventDot, dotClassName)} aria-hidden="true" />
                <span className={nc.eventLabel}>{label}</span>
              </span>
              <span className={nc.sep} aria-hidden="true" />
              <span className={nc.time}>{formatTimeAgo(item.eventDate)}</span>
            </div>
            <span className={nc.actions} onClick={(e) => e.stopPropagation()}>
              <LikeButton count={likeCount(item.uid)} liked={isLiked(item.uid)} onToggle={() => onLike(item.uid)} />
              <CommentCount count={commentCount(item.uid)} onClick={() => onOpen(item)} />
            </span>
          </div>
        </div>
      </li>
    );
  };

  /*
   * Front page (2026-12-10, from NYT, Mural, Farfetch and Perplexity Discover on
   * Mobbin): the page reads in bands. A lead band puts one image story wide, text
   * beside its media, next to a column of up to two stories without images; a row
   * band follows with the next three image stories. The lead swaps sides each band.
   * Stories without an image are a headline list (team, headline, description, meta)
   * in one card beside the lead: two of them stand about as tall as the lead, so
   * neither side has a hole, and the lead's image fills whatever difference is left.
   * A last row of two image stories shares the row's width rather than leaving a gap. Each kind keeps the
   * sort's order; the two kinds interleave by band, not strictly by date. When the
   * image stories run out, the rest are one wide headline list; when the text stories
   * run out, there is nothing to stand beside a lead, so the rest are rows of three.
   */
  type Band =
    | { kind: 'lead'; lead: ITeamNewsItem; side: ITeamNewsItem[]; flip: boolean }
    | { kind: 'row'; items: ITeamNewsItem[] }
    | { kind: 'text'; items: ITeamNewsItem[] };
  const mediaStories = visible.filter(hasMedia);
  const textStories = visible.filter((st) => !hasMedia(st));
  const bands: Band[] = [];
  for (let mi = 0, ti = 0, flip = false; mi < mediaStories.length || ti < textStories.length; ) {
    if (mi < mediaStories.length && ti < textStories.length) {
      const side = textStories.slice(ti, ti + 2);
      ti += side.length;
      bands.push({ kind: 'lead', lead: mediaStories[mi++], side, flip });
      flip = !flip;
      if (mi < mediaStories.length) {
        const items = mediaStories.slice(mi, mi + 3);
        mi += items.length;
        bands.push({ kind: 'row', items });
      }
    } else if (mi < mediaStories.length) {
      const items = mediaStories.slice(mi, mi + 3);
      mi += items.length;
      bands.push({ kind: 'row', items });
    } else {
      bands.push({ kind: 'text', items: textStories.slice(ti) });
      ti = textStories.length;
    }
  }

  return (
    <section className={local.newsPage} aria-labelledby="home-news-page-title">
      <a href={homeHref} className={local.newsBack}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Home
      </a>
      <div className={local.newsPageHeadRow}>
        <div className={local.newsPageHead}>
          <h1 id="home-news-page-title" className={local.newsPageTitle}>
            Network news
          </h1>
          <p className={local.newsPageSub}>{stories.length} stories from network teams</p>
        </div>
        <NewsSearch open value={query} onOpen={() => {}} onChange={setQuery} onBlur={() => {}} fieldRef={searchRef} />
      </div>
      {/* Phones: production's permanent full-width field under the header. */}
      <div className={tn.mobileSearchRow}>
        <SearchInput value={query} onChange={setQuery} placeholder="Search by news, teams…" />
      </div>

      <div className={tn.filterBar}>
        <div className={tn.catRow}>
          {pills.map((p) => (
            <button
              key={p.id}
              type="button"
              className={clsx(tn.cat, { [tn.catActive]: activeCat === p.id })}
              aria-pressed={activeCat === p.id}
              onClick={() => setCat(activeCat === p.id ? ALL : p.id)}
            >
              {p.label}
              {p.id !== ALL && <span>{p.count}</span>}
            </button>
          ))}
        </div>
        <div className={tn.filterActions}>
          <span className={tn.typeMobile}>
            <SortDropdown
              sortByLabel="Type:"
              options={pills.map((p) => ({ value: p.id, label: p.label }))}
              currentSort={activeCat}
              onSortChange={setCat}
            />
          </span>
          <SortDropdown
            sortByLabel="Sort by:"
            options={SORT_OPTIONS}
            currentSort={sort}
            onSortChange={(v) => setSort(v as TeamNewsSort)}
          />
        </div>
      </div>

      {onPersonalize && (
        /* 2026-11-06: signed out, the For You note becomes the offer (the note's layout:
           sentence left, action right), with the glossy primary so the ask isn't link ink. */
        <div className={local.personalize}>
          <p className={local.personalizeText}>
            <span className={local.personalizeLabel}>For you</span> · Sign up to see news picked for your
            skills, your team, and the teams you follow.
          </p>
          <Button size="s" style="fill" variant="primary" className={fb.glossy} onClick={onPersonalize}>
            Personalize my news
          </Button>
        </div>
      )}

      {/* Multi-tag scope: the same row as Home's feed (WeekFeed), without Follow. */}
      {topics.length > 0 && (
        <div className={local.tagScope}>
          <span className={sortCss.sortByLabel}>Filter:</span>
          {topics.map((t) => (
            <span key={t} className={clsx(v0.savedView, v0.savedFilterChip, nf.scopeChip)}>
              <span className={clsx(v0.savedViewBody, nf.scopeChipLabel)}>
                <strong>#{t}</strong>
              </span>
              <button
                type="button"
                className={v0.savedViewDelete}
                aria-label={`Stop filtering by #${t}`}
                onClick={() => toggleTopic(t)}
              >
                <svg viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          ))}
          <span className={nf.topicCount}>
            {scoped.length} {scoped.length === 1 ? 'story' : 'stories'}
          </span>
          {topics.length > 1 && (
            <button type="button" className={local.inlineLink} onClick={() => setTopics([])}>
              Clear all
            </button>
          )}
          {relatedTags.length > 0 && (
            <span className={local.tagSuggest}>
              <span className={local.tagSuggestLabel}>Narrow by</span>
              {relatedTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={local.tagAdd}
                  aria-label={`Also filter by #${t}`}
                  onClick={() => toggleTopic(t)}
                >
                  + #{t}
                </button>
              ))}
            </span>
          )}
        </div>
      )}

      {layout === 'front' ? (
        <div className={local.front}>
          {bands.map((band) =>
            band.kind === 'lead' ? (
              <div
                key={band.lead.uid}
                className={clsx(local.frontLeadBand, band.flip && local.frontLeadBandFlip)}
              >
                <article className={local.frontLead}>{renderCard(band.lead, true)}</article>
                {band.side.length > 0 && <ul className={local.frontList}>{band.side.map(renderHeadline)}</ul>}
              </div>
            ) : band.kind === 'row' ? (
              <div
                key={band.items[0].uid}
                className={clsx(local.frontRow, band.items.length === 2 && local.frontRowTwo)}
              >
                {band.items.map((item) => (
                  <article key={item.uid}>{renderCard(item)}</article>
                ))}
              </div>
            ) : (
              <ul key={band.items[0].uid} className={clsx(local.frontList, local.frontListWide)}>
                {band.items.map(renderHeadline)}
              </ul>
            ),
          )}
        </div>
      ) : (
        <ul className={local.newsGrid}>
          {cells.map((cell) =>
            cell.length === 2 ? (
              /* Two stories with no media share one cell, stacked, so together they
                 stand about as tall as an image card beside them instead of each stretching. */
              <li key={cell[0].uid} className={local.newsGridStack}>
                <ul className={local.newsGridStackList}>
                  {cell.map((item) => (
                    <li key={item.uid}>{renderCard(item)}</li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={cell[0].uid} className={clsx(!hasMedia(cell[0]) && local.newsGridSolo)}>
                {renderCard(cell[0])}
              </li>
            ),
          )}
        </ul>
      )}

      {visible.length === 0 && q && (
        <p className={local.weekEmpty}>
          No stories match “{query.trim()}”.{' '}
          <button type="button" className={local.inlineLink} onClick={() => setQuery('')}>
            Clear search
          </button>
        </p>
      )}
    </section>
  );
}
