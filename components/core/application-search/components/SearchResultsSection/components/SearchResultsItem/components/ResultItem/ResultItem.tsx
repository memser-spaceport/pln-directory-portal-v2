import Link from 'next/link';
import Image from 'next/image';
import React, { useCallback } from 'react';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';

import { SearchResultsItemProps } from '@/components/core/application-search/components/SearchResultsSection/components/SearchResultsItem';
import { FoundItem } from '@/services/search/types';
import { useUnifiedSearchAnalytics } from '@/analytics/unified-search.analytics';
import { recordMemberSignal, searchIndexToEntityType } from '@/services/member-signals/member-signals.service';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { OhBadge } from '@/components/core/OhBadge/OhBadge';
import { MemberAccessBadges } from '@/components/common/AccessLevelBadges/MemberAccessBadges';
import { TeamAccessBadge } from '@/components/common/AccessLevelBadges/TeamAccessBadge';

import { getFieldLabel } from '../../utils/getFieldLabel';

import s from '@/components/core/application-search/components/SearchResultsSection/SearchResultsSection.module.scss';
import { parseSafeHtml } from '@/utils/html';
import { SafeHtml } from '@/components/ui/SafeHtml';
import { eventLink } from '@/utils/all-events-link';

interface Props extends SearchResultsItemProps {
  item: FoundItem;
}

export function ResultItem(props: Props) {
  const { item, onSelect, onAskAi } = props;

  const router = useRouter();
  const analytics = useUnifiedSearchAnalytics();

  const defaultAvatar = item.image || getDefaultAvatar(item?.name);
  // LAB-3341: an event opens on the LabOS All Events page, not on the index's old events-app link.
  const event = item.index === 'events' ? eventLink(item.uid, item.source?.eventUrl) : null;
  const link = item.index === 'events' ? (event?.href ?? '') : `/${item.index}/${item.uid}`;
  const opensNewTab = item.index === 'events' ? !!event?.newTab : false;
  const matchedName = item.matches.find((match) => match.field === 'name');
  // Teams and members have a profile for AI Search to answer about.
  const askAi = item.index === 'teams' || item.index === 'members' ? onAskAi : undefined;

  const onClick = useCallback(() => {
    // First, because it counts the search, and that event goes before the click. A link that stays in LabOS closes the
    // search; one to another site opens in a new tab and leaves it open.
    onSelect?.(opensNewTab);
    analytics.onSearchResultClick(item);
    const entityType = searchIndexToEntityType(item.index);
    if (entityType) recordMemberSignal({ action: 'search-result-click', entityType, entityId: item.uid });
  }, [item, analytics, onSelect, opensNewTab]);

  return (
    <li className={clsx(s.foundItem, s.foundItemHost)}>
      <Link href={link} onClick={onClick} target={opensNewTab ? '_blank' : '_self'} className={s.foundItemLink}>
        <div className={clsx(s.header, askAi && s.headerAskable)}>
          <div className={s.avatar}>
            {/* Event covers come from external hosts (Luma and others) that the image optimizer refuses (LAB-2978). */}
            <Image src={defaultAvatar} alt={item.name} width={24} height={24} unoptimized={item.index === 'events'} />
          </div>
          {matchedName ? (
            <div className={s.name}>{parseSafeHtml(matchedName.content, 'searchHighlight')}</div>
          ) : (
            <div className={s.name}>{item.name}</div>
          )}
          {/* Admin-only: the API sends these fields only to a directory admin, and AccessBadge checks the viewer too. */}
          {item.index === 'teams' && <TeamAccessBadge accessLevel={item.accessLevel} className={s.accessBadge} />}
          {item.index === 'members' && (
            <MemberAccessBadges state={item.memberState} isJobAspirant={item.isJobAspirant} className={s.accessBadge} />
          )}
          {!!item.availableToConnect && (
            <div className={s.type}>
              <OhBadge variant="primary" />
            </div>
          )}
        </div>
        <ul className={s.matches}>
          {item.matches
            .filter((match) => match.field !== 'name')
            .map((match) => {
              return (
                <li key={match.field} className={s.matchRow}>
                  <div className={s.arrow}>
                    <Image src="/icons/row-arrow.svg" alt={item.name} width={26} height={26} />
                  </div>
                  <SafeHtml as="p" className={s.text} profile="searchHighlight" html={match.content} />
                  <div className={s.matchType}>{getFieldLabel(match.field)}</div>
                </li>
              );
            })}
        </ul>
      </Link>
      {askAi && (
        <button type="button" className={s.askAi} onClick={() => askAi(item)}>
          <span className={s.askAiIcon} aria-hidden="true" />
          Ask AI
        </button>
      )}
    </li>
  );
}
