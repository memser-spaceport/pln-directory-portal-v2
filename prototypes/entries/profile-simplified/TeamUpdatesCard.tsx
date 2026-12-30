'use client';

import Link from 'next/link';
import clsx from 'clsx';

import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { formatTimeAgo } from '@/utils/formatTimeAgo';
import card from '@/components/page/home/TeamNews/components/NewsCard/NewsCard.module.scss';

import { getTeamNews, newsHref } from '../news-shared/mockTeamNews';
import { EVENT_TYPE_DOT_CLASS, EVENT_TYPE_LABEL } from '../newsfeed-v0/eventMeta';
import s from './TabbedTeam.module.scss';

const SHOWN = 3;
const FEED = '/prototypes/homepage?state=signed-in&view=news';

/**
 * "Updates from Maya's team" in "Version: Tabs". Replaces member-profile's
 * tinted `MemberTeamUpdates` card here (references: X's "Today's News" and
 * Binance's "Latest News" side cards): the same white card as its neighbours,
 * a headline first, one quiet line under it.
 *
 * Left out on purpose: the tint, icon and rules, which made a side card the
 * loudest thing in the column; like and comment counts, mostly zeros here and
 * on the story itself; and the team's name on every row when there is only one
 * team. The kind of story takes that line, as on the team's own page. The
 * link says Network news because that is where it goes, not "View all".
 */
type Team = { id: string; name?: string | null };

export const teamUpdatesFor = (teams: Team[]) =>
  teams.flatMap((t) => getTeamNews(t.id, t.name ?? '')).sort((a, b) => b.eventDate.localeCompare(a.eventDate));

export function TeamUpdatesCard({
  teams,
  firstName,
  showAll = false,
}: {
  teams: Team[];
  firstName: string;
  /** Every story, newest first: the card is a tab of its own. */
  showAll?: boolean;
}) {
  const news = teamUpdatesFor(teams);
  if (news.length === 0) return null;

  /* Each team's newest story first, so one busy team can't take the card. */
  const newest = news.filter((n, i) => news.findIndex((x) => x.teamUid === n.teamUid) === i);
  const rows = showAll ? news : [...newest, ...news.filter((n) => !newest.includes(n))].slice(0, SHOWN);
  const oneTeam = newest.length === 1;

  return (
    <DetailsSection>
      <DetailsSectionHeader title={`Updates from ${firstName}’s ${oneTeam ? 'team' : 'teams'}`}>
        <Link href={FEED} className={s.headLink}>
          Network news
        </Link>
      </DetailsSectionHeader>
      <ul className={s.updates}>
        {rows.map((item) => (
          <li key={item.uid}>
            <Link href={newsHref(item)} className={s.update}>
              <span className={s.updateTitle}>{item.title}</span>
              <span className={s.updateMeta}>
                <span
                  className={clsx(card.eventDot, EVENT_TYPE_DOT_CLASS[item.eventType], s.updateDot)}
                  aria-hidden="true"
                />
                {[EVENT_TYPE_LABEL[item.eventType], !oneTeam && item.teamName, formatTimeAgo(item.eventDate)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </DetailsSection>
  );
}
