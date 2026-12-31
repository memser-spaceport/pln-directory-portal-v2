'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { sanitizeHtml } from '@/utils/html';
import { SafeHtml } from '@/components/ui/SafeHtml';

import { ArrowBackIcon, CloseIcon } from '@/components/icons';
import { useCurrentUserStore } from '@/services/auth/store';
import { recordMemberSignal } from '@/services/member-signals/member-signals.service';
import { recordTeamView } from '@/services/teams/teamViews.service';
import { FollowButton } from '@/components/ui/FollowButton';
import { AskAgentButton } from '@/components/core/labos-agent/AskAgentButton/AskAgentButton';
import type { TeamNewsAnalyticsSource } from '@/analytics/team-news.analytics';
import type { ITeamNewsItem } from '@/types/team-news.types';

import { formatTimeAgo } from '@/utils/formatTimeAgo';
import { getTeamLogoFallback } from '../../utils/getTeamLogoFallback';
import { getEventTypeConfig } from '../../utils/getEventTypeConfig';
import { getNewsSourcesWithPrimaryFallback, type NewsSourceFields } from '../../utils/getNewsSources';

import { UpvoteButton } from '../NewsCard/components/UpvoteButton';
import { NewsShareMenu } from '../NewsShareMenu';
import { ViewCount } from '../ViewCount/ViewCount';
import { FeedCommentsThread } from '../FeedCommentsThread/FeedCommentsThread';
import { NewsTagChips } from '../NewsTagChips';
import { getNewsImageSources, NewsImage } from '../NewsImage';

import newsCardStyles from '../NewsCard/NewsCard.module.scss';
import s from './NewsDetailModal.module.scss';

export const TITLE_ID = 'news-detail-modal-title';

/**
 * The story fields this body reads (LAB-3591). Home sends its stories trimmed to these, so a field read here that the
 * trimmed story lacks is a type error, not a blank in the modal.
 */
export type NewsDetailItem = Pick<
  ITeamNewsItem,
  | 'uid'
  | 'teamUid'
  | 'teamName'
  | 'teamLogoUrl'
  | 'eventType'
  | 'eventDate'
  | 'title'
  | 'summary'
  | 'contentHtml'
  | 'tags'
  | 'imageUrl'
  | 'image'
  | 'isTeamPosted'
  | 'viewCount'
  | 'upvoteCount'
  | 'viewerHasUpvoted'
> &
  NewsSourceFields;

interface NewsDetailBodyProps<T extends NewsDetailItem> {
  /** Resolved from overlay-merged items — carries live viewerHasUpvoted/upvoteCount.
   *  The single source of truth; no separate viewer-state props that could disagree. */
  item: T;
  onClose: () => void;
  /** Leads the header with Back when a shell drills IN PLACE rather than opening
   *  its own overlay (the team profile's news archive). Absent on /home, where
   *  the modal is the only layer and there is nothing behind it to go back to. */
  onBack?: () => void;
  onUpvoteToggle: (item: T) => void;
  isFollowing?: boolean;
  /** Omitted on a team profile — the page is that team, and it carries its own
   *  follow block; a second control for the same thing would be two answers. */
  onFollowToggle?: (teamUid: string, teamName: string, isCurrentlyFollowing: boolean) => void;
  /** Attribution for the thread and share menu. /home reads 'news-modal'; the team
   *  profile passes where the reader was when they opened the story. */
  source?: TeamNewsAnalyticsSource;
  /** Where a guest is sent to sign in. /home builds `/home?news=<uid>#login` so the
   *  round-trip restores the story; other surfaces fall back to the current URL,
   *  which keeps the reader on the page they were reading. */
  loginHref?: string;
  /** Lifted: while the share popover is open the SHELL detaches its own
   *  Escape/backdrop closers, so the first Escape closes the popover, not the modal. */
  onShareOpenChange?: (open: boolean) => void;
  /** Home only: makes the `#tag` chips links that filter the feed by that tag
   *  (LAB-3010). Other hosts leave it out, so their chips stay grey labels. */
  onTagSelect?: (tag: string) => void;
  /** The feed's tag scope: one tag, or the new Home's stacked list (LAB-3125). */
  activeTag?: string | readonly string[];
  /** New Home only (LAB-3134): the story's `imageUrl` as the header image under the headline. Opt-in, so the old
   *  Home and the team and member profiles, which share this body, stay text-only. */
  showImage?: boolean;
  /** Signed-out Like on Home and News. Other hosts keep the `#login` gate. */
  onGuestUpvote?: () => void;
}

/**
 * One story, in full — header, body and footer actions, as three siblings for
 * whatever shell wraps them.
 *
 * Presentational on purpose: /home's `NewsDetailModal` puts it in its own
 * overlay, while the team profile's archive renders it INSIDE the box the list
 * was in, so clicking a row drills rather than stacking a second modal on the
 * first. Both shells are flex columns, so head/body/footer land the same way in
 * each and a story reads identically wherever it's opened.
 */
export function NewsDetailBody<T extends NewsDetailItem>({
  item,
  onClose,
  onBack,
  onUpvoteToggle,
  isFollowing = false,
  onFollowToggle,
  source = 'news-modal',
  loginHref,
  onShareOpenChange,
  onTagSelect,
  activeTag,
  showImage = false,
  onGuestUpvote,
}: NewsDetailBodyProps<T>) {
  const router = useRouter();
  const { currentUser, isHydrated } = useCurrentUserStore();

  // Every shell that opens a story renders this body, so one effect covers a row click, a deep link and the
  // team and member profile lists. The backend keeps one view per story per day.
  useEffect(() => {
    recordMemberSignal({ action: 'view', entityType: 'news-item', entityId: item.uid });
    void recordTeamView(item.teamUid);
  }, [item.uid, item.teamUid]);

  // Move focus into the newly rendered view — Back when the shell drilled in
  // place (the way out of where you just arrived), Close otherwise. A callback
  // ref, not a mount effect: the shared Modal portals its children only after
  // its own client-mount effect, so this component's effects run before the
  // button exists in the DOM — the ref fires exactly when it attaches.
  const focusOnAttach = useCallback((node: HTMLButtonElement | null) => {
    node?.focus();
  }, []);

  const gateGuest = () => {
    // Constructed, not read from location.href — /home's URL write on open is
    // synchronous (history.replaceState), but building the target explicitly
    // keeps the login round-trip correct even if that ever changes. Elsewhere
    // there is no ?news= param to carry, so the current URL is the target.
    const href = loginHref ?? `${window.location.pathname}${window.location.search}#login`;
    // scroll: false — Next resolves this push as a real navigation (its
    // canonicalUrl never learned the ?news= param, since useNewsDeepLink
    // writes it via raw history.replaceState) and would otherwise reset
    // the feed's scroll position to the top on every guest login-gate.
    router.push(href, { scroll: false });
  };

  const handleFollowClick = () => {
    if (!currentUser) {
      gateGuest();
      return;
    }
    onFollowToggle?.(item.teamUid, item.teamName, isFollowing);
  };

  const handleUpvoteClick = () => {
    if (!currentUser) {
      if (onGuestUpvote) {
        onGuestUpvote();
        return;
      }
      gateGuest();
      return;
    }
    onUpvoteToggle(item);
  };

  const { label: eventTypeLabel, dotClassName: eventTypeDotClassName } = getEventTypeConfig(item.eventType);
  const sources = getNewsSourcesWithPrimaryFallback(item);
  const imageSources = getNewsImageSources(item.imageUrl, item.image);
  // Rich body from the API where present (older items fall back to the plain
  // summary until re-enriched server-side). Sanitized — never render raw.
  const sanitizedContentHtml = useMemo(() => sanitizeHtml(item.contentHtml, 'teamNews') || null, [item.contentHtml]);

  return (
    <>
      {/* Sticky header: Back (when drilled) + team identity on the left,
          standardized close button on the right — pinned above the scrolling body. */}
      <div className={s.head}>
        <div className={s.headIdentity}>
          {onBack && (
            <button
              ref={focusOnAttach}
              type="button"
              className={s.backButton}
              onClick={onBack}
              aria-label="Back to the news list"
            >
              <ArrowBackIcon width={18} height={18} />
              <span>Back</span>
            </button>
          )}
          {item.teamLogoUrl ? (
            <SmallPhoto size={32} className={newsCardStyles.logo} src={item.teamLogoUrl} alt="" loading="lazy" />
          ) : (
            <div className={newsCardStyles.logoFallback}>{getTeamLogoFallback(item.teamName)}</div>
          )}
          <a
            href={`/teams/${item.teamUid}`}
            target="_blank"
            rel="noopener noreferrer"
            className={newsCardStyles.teamName}
          >
            {item.teamName}
          </a>
          {isHydrated && onFollowToggle && (
            <FollowButton following={isFollowing} onClick={handleFollowClick} name={item.teamName} size="compact" />
          )}
        </div>
        <button
          ref={onBack ? undefined : focusOnAttach}
          type="button"
          className={s.closeButton}
          aria-label="Close"
          onClick={onClose}
        >
          <CloseIcon width={20} height={20} color="#0a0c11" />
        </button>
      </div>

      <div className={s.body}>
        <div className={newsCardStyles.meta}>
          <span className={newsCardStyles.eventType}>
            <span className={`${newsCardStyles.eventDot} ${eventTypeDotClassName}`} aria-hidden="true" />
            <span className={newsCardStyles.eventLabel}>{eventTypeLabel}</span>
          </span>
          <span className={newsCardStyles.sep} aria-hidden="true" />
          <span className={newsCardStyles.time}>{formatTimeAgo(item.eventDate)}</span>
        </div>

        <NewsTagChips
          tags={item.tags}
          eventType={item.eventType}
          variant="detail"
          onSelect={onTagSelect}
          active={activeTag}
        />

        <h3 id={TITLE_ID} className={s.title}>
          {item.title}
        </h3>

        {/* Where a video would play: under the headline, above the body. */}
        {showImage && imageSources && <NewsImage {...imageSources} variant="hero" />}

        {sanitizedContentHtml ? (
          <SafeHtml className={s.content} profile="teamNews" html={sanitizedContentHtml} />
        ) : (
          item.summary && <p className={clsx(s.content, s.contentPlain)}>{item.summary}</p>
        )}

        {sources.length > 0 && (
          <>
            {item.isTeamPosted ? (
              <p className={s.disclaimer}>ⓘ Posted by {item.teamName}.</p>
            ) : (
              (item.summary || sanitizedContentHtml) && (
                <p className={s.disclaimer}>ⓘ This summary was written by AI from the linked sources.</p>
              )
            )}
            <div className={s.sources}>
              <span className={s.sourcesLabel}>Source</span>
              {sources.map(({ domain, url }) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={s.sourceLink}
                  onClick={() => recordMemberSignal({ action: 'view', entityType: 'news-item', entityId: item.uid })}
                >
                  {domain}
                </a>
              ))}
            </div>
          </>
        )}

        {/* Always expanded in the modal (prototype's FeedDetailModal parity). */}
        <FeedCommentsThread itemUid={item.uid} kind="news" source={source} />
      </div>

      <div className={s.footer}>
        {/* LabOS agent (LAB-3298): absent unless the visitor passes the agent gate. Opening the agent closes the
            story, so the panel is the only layer. */}
        <AskAgentButton
          className={s.askAgent}
          context={{ page: 'news-story', newsUid: item.uid, label: item.title }}
          onOpened={onClose}
        />
        <span className={s.footerActions}>
          <NewsShareMenu item={item} source={source} variant="button" side="top" onOpenChange={onShareOpenChange} />
          <ViewCount count={item.viewCount} exact />
          {/* Gated on hydration (like the feed rows) so a pre-hydration click on a
              deep-linked modal can't misread a signed-in viewer as a guest. */}
          {isHydrated && (
            <UpvoteButton
              count={item.upvoteCount ?? 0}
              voted={Boolean(item.viewerHasUpvoted)}
              onToggle={handleUpvoteClick}
            />
          )}
        </span>
      </div>
    </>
  );
}
