'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';

import card from '@/components/page/home/TeamNews/components/NewsCard/NewsCard.module.scss';
import { formatTimeAgo } from '@/utils/formatTimeAgo';

import { FeedDetailModal } from '../newsfeed-v0/FeedDetailModal';
import { EVENT_TYPE_DOT_CLASS, EVENT_TYPE_HEX, EVENT_TYPE_LABEL } from '../newsfeed-v0/eventMeta';
import { placeholderLogo } from '../teams/placeholderLogo';
import { TEAM_NEWS, isWhiteMarkLogo, type ImpactTeam, type TeamStory } from './mocks';
import d from './DirectoryImpact.module.scss';
import s from './TeamNewsRow.module.scss';

const MAX = 4;
/** One card alone reads as a banner for that team, so the row needs two. */
const MIN = 2;
const FEED = '/prototypes/homepage?state=signed-in&view=news';

/**
 * Recent news above the teams (Polina, 2026-12-29): someone who knows none of
 * the names reads what happened and finds a team that way.
 *
 * So each card starts with the team (logo, name, focus area), then the headline
 * and two lines of the story, because a headline alone means little about a
 * team you don't know. The team opens its page; the rest of the card opens the story in
 * place, and the story carries View team.
 *
 * One story per team, so a busy team can't take the row. It follows the list
 * under it: a chosen collection or filter shows only those teams' news.
 */
export function TeamNewsRow({ teams, teamHref }: { teams: ImpactTeam[]; teamHref: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [liked, setLiked] = useState<string[]>([]);

  // One full row at the grid's own column count; below 1024 the row scrolls and shows them all.
  const rowRef = useRef<HTMLUListElement>(null);
  const [columns, setColumns] = useState(3);

  const byId = new Map(teams.map((t) => [t.id, t]));
  const stories = TEAM_NEWS.filter(
    (n, i) => byId.has(n.teamId) && TEAM_NEWS.findIndex((x) => x.teamId === n.teamId) === i,
  ).slice(0, MAX);
  const shown = stories.length >= MIN;

  useLayoutEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      setColumns(style.display === 'grid' ? style.gridTemplateColumns.split(' ').length : MAX);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown]);

  if (!shown) return null;

  const open = stories.find((n) => n.id === openId);
  const openTeam = open && byId.get(open.teamId);

  return (
    <section className={s.root} aria-labelledby="team-news-title">
      <div className={d.groupHead}>
        <h2 id="team-news-title" className={d.tierTitle}>
          Latest news
        </h2>
        <Link href={FEED} className={clsx(d.seeAll, s.feedLink)}>
          Network news
        </Link>
      </div>

      <ul ref={rowRef} className={s.row}>
        {stories.slice(0, columns).map((n) => (
          <StoryCard
            key={n.id}
            story={n}
            team={byId.get(n.teamId)!}
            teamHref={teamHref}
            onOpen={() => setOpenId(n.id)}
          />
        ))}
      </ul>

      <FeedDetailModal
        detail={
          open && openTeam
            ? {
                id: open.id,
                kind: 'news',
                title: open.title,
                name: openTeam.name ?? '',
                sub: openTeam.shortDescription ?? undefined,
                // The store's white marks vanish on the modal's white tile; its initials stand in.
                logoUrl: isWhiteMarkLogo(openTeam.logo) ? null : openTeam.logo,
                kicker: EVENT_TYPE_LABEL[open.type],
                kickerColor: EVENT_TYPE_HEX[open.type],
                summary: open.summary,
                time: storyTime(open),
                authored: true,
              }
            : null
        }
        onClose={() => setOpenId(null)}
        likeCount={open && liked.includes(open.id) ? 1 : 0}
        liked={!!open && liked.includes(open.id)}
        onToggleLike={() =>
          open && setLiked((l) => (l.includes(open.id) ? l.filter((x) => x !== open.id) : [...l, open.id]))
        }
        citationStyle="off"
        showComments={false}
        footerAction={
          <Link href={teamHref} className={d.seeAll}>
            View team
          </Link>
        }
      />
    </section>
  );
}

const storyTime = (n: TeamStory) => new Date(Date.now() - n.daysAgo * 86_400_000).toISOString();

function StoryCard({
  story,
  team,
  teamHref,
  onOpen,
}: {
  story: TeamStory;
  team: ImpactTeam;
  teamHref: string;
  onOpen: () => void;
}) {
  return (
    <li className={s.card}>
      <Link href={teamHref} className={clsx(d.person, s.team)}>
        <img
          src={team.logo ?? placeholderLogo(team.name)}
          alt=""
          width={32}
          height={32}
          className={clsx(d.personImage, d.personImageSquare)}
        />
        <span className={d.personText}>
          <span className={d.personName}>{team.name}</span>
          {team.focusArea && <span className={clsx(d.personSub, s.area)}>{team.focusArea}</span>}
        </span>
      </Link>
      {/* Its ::after covers the card, so a press anywhere but the team opens the story. */}
      <button type="button" className={s.title} onClick={onOpen}>
        {story.title}
      </button>
      <p className={s.summary}>{story.summary}</p>
      <span className={s.meta}>
        <span className={clsx(card.eventDot, EVENT_TYPE_DOT_CLASS[story.type])} aria-hidden="true" />
        {EVENT_TYPE_LABEL[story.type]} · {formatTimeAgo(storyTime(story))}
      </span>
    </li>
  );
}
