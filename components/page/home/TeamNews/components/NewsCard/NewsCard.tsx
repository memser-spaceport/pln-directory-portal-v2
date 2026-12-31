'use client';

import clsx from 'clsx';
import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { formatTimeAgo } from '@/utils/formatTimeAgo';
import { useCardVisibilityTracking } from '@/hooks/useCardVisibilityTracking';
import { useCurrentUserStore } from '@/services/auth/store';
import type { TeamNewsAnalyticsSource } from '@/analytics/team-news.analytics';
import type { ITeamNewsItem } from '@/types/team-news.types';
import { FollowButton } from '@/components/ui/FollowButton';

import { getTeamLogoFallback } from '../../utils/getTeamLogoFallback';
import { getEventTypeConfig } from '../../utils/getEventTypeConfig';
import { hasNewsSource } from '../../utils/getNewsSources';

import { UpvoteButton } from './components/UpvoteButton/UpvoteButton';
import { CommentButton } from './components/CommentButton/CommentButton';
import { NewsShareMenu } from '../NewsShareMenu';
import { SourceList } from '../SourceList/SourceList';
import { TruncatedSummary } from './TruncatedSummary';
import { ViewCount } from '../ViewCount/ViewCount';
import { NewsTagChips } from '../NewsTagChips';
import { getNewsImageSources, NewsImage } from '../NewsImage';
import { NewsCardFull } from './NewsCardFull';
import { recordMemberSignal } from '@/services/member-signals/member-signals.service';

import s from './NewsCard.module.scss';

interface NewsCardProps {
  item: ITeamNewsItem;
  position?: number;
  onClick?: (item: ITeamNewsItem) => void;
  hideTeamLink?: boolean;
  hideTeam?: boolean;
  /** `full`: the new Home's stream card (LAB-3125, NewsCardFull): the story in full, `#tag` links, inline comments. */
  variant?: 'default' | 'flat' | 'outline' | 'full';
  compact?: boolean;
  className?: string;
  analyticsSource?: TeamNewsAnalyticsSource;
  isFollowing?: boolean;
  onFollowToggle?: (teamUid: string, teamName: string, isCurrentlyFollowing: boolean) => void;
  upvoteCount?: number;
  viewerHasUpvoted?: boolean;
  onUpvoteToggle?: (item: ITeamNewsItem) => void;
  /**
   * Renders a measured two-line teaser with an inline "… Show more" button.
   * Mounts per-card layout measurement (TruncatedSummary) — rail-only by
   * design; never pass from modal-sized lists.
   */
  onShowMore?: (item: ITeamNewsItem) => void;
  /** Render the summary in full, overriding the compact two-line clamp (modal feed). */
  fullSummary?: boolean;
  /**
   * Opens the story in a dialog instead of leaving for `sourceUrl`, and lights
   * up the Share and Comments actions — the row the feed already renders
   * (NewsGroupCard). A profile rail is somewhere the reader is mid-task:
   * bouncing the whole page out to a publisher on a stray tap costs them the
   * scroll position and everything they had open, and the tap target here is a
   * whole card. The source is still one deliberate click away, from the meta
   * line or from inside the story.
   *
   * `via` is which affordance asked — the row itself or the comment count. The
   * caller owns the analytics for it: the row already reports through `onClick`,
   * so only the comment path is the caller's to record.
   */
  onOpenDetail?: (item: ITeamNewsItem, via: 'row' | 'comments') => void;
  /**
   * Report this card as read once it has been half on screen — the same
   * impression the feed's own rows record, which is what the Views count on
   * this very card is counting. Omit it and the card displays a number it
   * never contributes to.
   *
   * The queue and its dedup live in the caller's useTeamNewsImpressions
   * instance, so a story listed twice on one surface is still one view.
   */
  onVisible?: (uid: string) => void;
  /**
   * The tags are links that change the feed's tag scope. Always shown on `full`; on the other variants the tag row
   * only renders when this is passed (the news page's grid, LAB-3126).
   */
  onTagSelect?: (tag: string) => void;
  /** The feed's tag scope, shown selected on the tags. */
  activeTags?: readonly string[];
  /** `full` only: an editorial top story (rank 1–3), badged "Top story". */
  isTopStory?: boolean;
  /**
   * Boxed card only: the story's image (`imageUrl`) at the card's full width under the tags, above the meta line
   * (LAB-3126). Off by default, so the card's other surfaces stay text only.
   */
  showImage?: boolean;
  /**
   * Boxed card only: the card fills its grid cell. The headline clamps to two lines and the summary to three, and the
   * image and meta line sit on the card's floor, so a row's images line up (the news page's grid, LAB-3126).
   */
  stretch?: boolean;
  /**
   * Boxed card only, the news page's front page (LAB-3607, prototype "Front page" layout):
   * - `lead`: the band's wide story. From 640px the image sits beside the text, at the text column's height, and the
   *   headline is 24px; below 640px it is the plain card.
   * - `brief`: a story in the band's side column. No box of its own (the column is the box), no Follow, tags, image
   *   or Views; the headline is 16px.
   */
  layout?: 'lead' | 'brief';
  /**
   * A signed-out reader pressed Follow or Like. Without it they go to `#login`, as on the previous Home; the new
   * Home passes its sign-up door instead.
   */
  onNeedsAccount?: () => void;
  /** Like only. When set, a signed-out Like uses this instead of `onNeedsAccount`. */
  onLikeNeedsAccount?: () => void;
}

/** The news card. The `full` variant is its own component, so its comment-thread state stays out of the others. */
export const NewsCard = (props: NewsCardProps) =>
  props.variant === 'full' ? <NewsCardFull {...props} /> : <NewsCardBase {...props} />;

const NewsCardBase = ({
  item,
  position = 0,
  onClick,
  hideTeamLink = false,
  hideTeam = false,
  variant = 'default',
  compact = false,
  className,
  analyticsSource = 'home',
  isFollowing = false,
  onFollowToggle,
  upvoteCount = 0,
  viewerHasUpvoted = false,
  onUpvoteToggle,
  onShowMore,
  fullSummary = false,
  onOpenDetail,
  onVisible,
  onTagSelect,
  activeTags,
  showImage = false,
  stretch = false,
  layout,
  onNeedsAccount,
  onLikeNeedsAccount,
}: NewsCardProps) => {
  const brief = layout === 'brief';
  const router = useRouter();
  const { currentUser, isHydrated } = useCurrentUserStore();
  const imageSources = getNewsImageSources(item.imageUrl, item.image);

  const askForAccount = () => {
    if (onNeedsAccount) {
      onNeedsAccount();
      return;
    }
    router.push(`${window.location.pathname}${window.location.search}#login`, { scroll: false });
  };

  // Memoized so the observer isn't torn down and rebuilt on every unrelated
  // re-render (an upvote overlay merge re-creates every item in the list).
  const handleVisible = useCallback(() => onVisible?.(item.uid), [onVisible, item.uid]);
  const cardRef = useCardVisibilityTracking<HTMLDivElement>({
    onVisible: handleVisible,
    threshold: 0.5,
    trackOnce: true,
    enabled: Boolean(onVisible),
  });

  const handleFollowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) {
      askForAccount();
      return;
    }
    onFollowToggle?.(item.teamUid, item.teamName, isFollowing);
  };

  const handleUpvoteToggle = () => {
    if (!currentUser) {
      if (onLikeNeedsAccount) {
        onLikeNeedsAccount();
        return;
      }
      askForAccount();
      return;
    }
    onUpvoteToggle?.(item);
  };

  const handleClick = () => {
    onClick?.(item);
    if (onOpenDetail) {
      onOpenDetail(item, 'row');
      return;
    }
    // Going straight to the source counts as reading the story.
    recordMemberSignal({ action: 'view', entityType: 'news-item', entityId: item.uid });
    window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Only act on keys pressed on the card itself — Enter on an inner button
    // (Upvote/SourceList) must not also open the article.
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const { label: eventTypeLabel, dotClassName: eventTypeDotClassName } = getEventTypeConfig(item.eventType);

  const body = (
    <>
      {!hideTeam && (
        <div className={s.head}>
          {item.teamLogoUrl ? (
            <SmallPhoto size={32} className={s.logo} src={item.teamLogoUrl} alt="" loading="lazy" />
          ) : (
            <div className={s.logoFallback}>{getTeamLogoFallback(item.teamName)}</div>
          )}
          {hideTeamLink ? (
            <span className={s.teamName}>{item.teamName}</span>
          ) : (
            <a
              href={`/teams/${item.teamUid}`}
              target="_blank"
              rel="noopener noreferrer"
              className={s.teamName}
              onClick={(e) => e.stopPropagation()}
            >
              {item.teamName}
            </a>
          )}
          {isHydrated && onFollowToggle && !brief && (
            <FollowButton following={isFollowing} onClick={handleFollowClick} name={item.teamName} size="compact" />
          )}
        </div>
      )}
      <h3 className={clsx(s.headline, compact && s.headlineCompact)}>{item.title}</h3>
      {item.summary &&
        (onShowMore && !fullSummary ? (
          <TruncatedSummary summary={item.summary} title={item.title} onShowMore={() => onShowMore(item)} />
        ) : (
          <p className={clsx(s.summary, compact && !fullSummary && s.summaryCompact)}>{item.summary}</p>
        ))}
      {onTagSelect && !brief && (
        <NewsTagChips
          tags={item.tags}
          eventType={item.eventType}
          variant="card"
          onSelect={onTagSelect}
          active={activeTags}
          ungated
        />
      )}
    </>
  );

  // Not a control: a click on the image opens the story with the card.
  const media = showImage && imageSources && !brief && (
    <div className={s.cardMedia}>
      <NewsImage {...imageSources} variant="wide" />
    </div>
  );

  const metaLine = (
    <div className={s.metaLine}>
      <div className={clsx(s.meta, compact && s.metaCompact)}>
        <span className={s.eventType}>
          <span className={`${s.eventDot} ${eventTypeDotClassName}`} aria-hidden="true" />
          <span className={clsx(s.eventLabel, compact && s.eventLabelCompact)}>{eventTypeLabel}</span>
        </span>
        {hasNewsSource(item) && (
          <>
            <span className={s.sep} aria-hidden="true" />
            <SourceList item={item} position={position} analyticsSource={analyticsSource} compact={compact} />
          </>
        )}
        <span className={s.sep} aria-hidden="true" />
        <span className={s.time}>{formatTimeAgo(item.eventDate)}</span>
      </div>
      {/* Share · Views · Like · Comments — the feed row's order (NewsGroupCard),
          so one story carries one set of actions wherever it's read. Share and
          Comments only appear where the card can open the story: without a
          detail view a comment count would point at nothing. */}
      <span className={s.actions}>
        {onOpenDetail && <NewsShareMenu item={item} source={analyticsSource} />}
        {!brief && <ViewCount count={item.viewCount} />}
        {/* Gated on hydration (like FollowButton) so a pre-hydration click
            can't misread a signed-in viewer as a guest. */}
        {isHydrated && onUpvoteToggle && (
          <UpvoteButton count={upvoteCount} voted={viewerHasUpvoted} onToggle={handleUpvoteToggle} />
        )}
        {onOpenDetail && (
          // opensDetail: nothing unfolds in place — a thread inside a ~340px
          // rail would push the rest of the news off-screen, the same call the
          // top-stories band makes.
          <CommentButton itemUid={item.uid} open={false} onToggle={() => onOpenDetail(item, 'comments')} opensDetail />
        )}
      </span>
    </div>
  );

  return (
    <div
      ref={cardRef}
      // Opens a dialog here, still leaves the page without `onOpenDetail` — the
      // role has to say which, or the announcement promises the wrong thing.
      // role="button" is also what NewsDetailModal's focus restore looks for
      // when it hands focus back to the row that opened it.
      role={onOpenDetail ? 'button' : 'link'}
      aria-haspopup={onOpenDetail ? 'dialog' : undefined}
      tabIndex={0}
      data-story-uid={item.uid}
      className={clsx(
        variant === 'flat' ? s.cardFlat : brief ? s.cardBrief : s.card,
        variant === 'outline' && s.cardOutline,
        compact && s.compact,
        stretch && s.cardStretch,
        layout === 'lead' && s.cardLead,
        className,
      )}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {layout === 'lead' ? (
        // The text column beside the image (from 640px); below 640px it lets its children flow into the card.
        <>
          <div className={s.leadText}>
            {body}
            {metaLine}
          </div>
          {media}
        </>
      ) : (
        <>
          {body}
          {media}
          {metaLine}
        </>
      )}
    </div>
  );
};
