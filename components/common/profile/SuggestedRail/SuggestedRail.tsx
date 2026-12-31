import clsx from 'clsx';
import Link from 'next/link';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { getTeamLogoFallback } from '@/components/page/home/TeamNews/utils/getTeamLogoFallback';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import type { SuggestedItem } from '@/services/profile-suggestions/profile-suggestions.service';

import { SuggestedRailTracker } from './SuggestedRailTracker';
import { SuggestedTeamFollow } from './SuggestedTeamFollow';

// The rail's card chrome on the profile pages, and the Teams to follow rows.
import book from '@/components/page/member-details/BookWithOther/BookWithOther.module.scss';
import rail from '@/components/page/home/TeamNews/components/NewsRail/NewsRail.module.scss';
import s from './SuggestedRail.module.scss';

interface Props {
  kind: 'member' | 'team';
  items: SuggestedItem[];
  className?: string;
}

/**
 * "Similar member profiles" on a member's profile, "Teams you might like" on a team's (LAB-3731). The list comes from
 * the server as props, so the links are in the HTML and every visitor sees the same rows.
 *
 * Ported from `prototypes/entries/profile-shared/SuggestedRail`: the rows of `TeamsToFollowCard` in the rail card the
 * profile pages use. The description is two lines, not three, because the team page's rail is capped to the viewport
 * and this card shares it with the news list. Member rows are round and have no Follow.
 */
export function SuggestedRail({ kind, items, className }: Props) {
  if (items.length === 0) return null;

  const title = kind === 'team' ? 'Teams you might like' : 'Similar member profiles';

  return (
    <section className={clsx(book.root, className)} aria-label={title}>
      <SuggestedRailTracker kind={kind} itemCount={items.length} />
      <h2 className={clsx(book.header, s.title)}>{title}</h2>
      <div className={s.list}>
        {items.map((item, position) => (
          <div key={item.uid} className={rail.railRow}>
            {kind === 'team' && !item.image ? (
              <div className={rail.railLogoFallback} aria-hidden="true">
                {getTeamLogoFallback(item.name)}
              </div>
            ) : (
              <SmallPhoto
                size={32}
                className={clsx(rail.railLogo, kind === 'member' && s.round)}
                src={item.image || getDefaultAvatar(item.name)}
                alt=""
                loading="lazy"
              />
            )}
            <span className={rail.railInfo}>
              <span className={rail.railNameRow}>
                <Link
                  href={`/${kind === 'team' ? 'teams' : 'members'}/${item.uid}`}
                  prefetch={false}
                  className={rail.railName}
                  data-suggestion-link=""
                >
                  {item.name}
                </Link>
                {kind === 'team' && <SuggestedTeamFollow teamUid={item.uid} teamName={item.name} position={position} />}
              </span>
              {item.subtitle && <span className={clsx(rail.railReason, s.twoLines)}>{item.subtitle}</span>}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
