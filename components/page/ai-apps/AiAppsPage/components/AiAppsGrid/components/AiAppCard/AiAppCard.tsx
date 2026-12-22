'use client';
import { type MouseEvent } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';

import { useAiAppsAnalytics } from '@/analytics/ai-apps.analytics';
import { DocumentIcon, EyeIcon, UsersThreeIcon } from '@/components/icons';
import { Button } from '@/components/common/Button';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import {
  AiApp,
  aiAppStatusLabel,
  aiAppTarget,
  deployFailureKind,
  getAiAppOwners,
  hasPrd,
  isPrivateAiApp,
} from '@/services/ai-apps/ai-apps.service';
import { AvatarGroup } from '@/components/core/UpdatesPanel/NotificationItem/components/AttendeesRow/components/AvatarGroup/AvatarGroup';
import { formatAiAppDate, formatCount } from '@/utils/ai-apps.utils';
import { DetailsItem } from '@/components/core/UpdatesPanel/NotificationItem/components/NotificationFooter/components/DetailsItem';
import nf from '@/components/core/UpdatesPanel/NotificationItem/components/NotificationFooter/NotificationFooter.module.scss';

import { AiAppTagChips } from '@/components/page/ai-apps/components/AiAppTagChips';

import { AppActionsMenu } from '../../../AppActionsMenu';

import s from './AiAppCard.module.scss';

interface Props {
  app: AiApp;
  onSelect?: () => void;
  /**
   * Render the manage ⋯ menu. The caller applies the canManage heuristic
   * (creator or directory admin); the menu itself confirms against the
   * detail endpoint when opened.
   */
  canManage?: boolean;
  onEdit?: () => void;
  onAccess?: () => void;
  onDeployment?: () => void;
  onDelete?: () => void;
  /** Open the deployment-logs modal; `source` says which affordance was used. */
  onLogs?: (source: 'menu' | 'failure-strip') => void;
  /** Open the public App Details (one-pager) viewer. Shown to every viewer when a one-pager exists. */
  onViewDetails?: () => void;
}

export function AiAppCard(props: Props) {
  const { app, onSelect, canManage, onEdit, onAccess, onDeployment, onDelete, onLogs, onViewDetails } = props;
  const analytics = useAiAppsAnalytics();

  const owners = getAiAppOwners(app);

  const handleAuthorClick = (e: MouseEvent, owner: { uid: string; name: string }) => {
    if (onSelect) e.stopPropagation();
    analytics.onAuthorClicked(app.uid, owner.uid, owner.name);
  };

  const handleCardClick = () => {
    analytics.onCardClicked(app.uid, app.name);
  };

  const isDraft = app.status === 'DRAFT';
  const isDeploying = app.status === 'DEPLOYING';
  const failureKind = deployFailureKind(app);

  const showManageMenu = !!canManage && !!onEdit && !!onAccess && !!onDeployment && !!onDelete;
  const showDetailsButton = !!onViewDetails && hasPrd(app);
  // Failure UI is manager-only: a visitor's card must be indistinguishable from
  // a healthy one, whatever the deploy state. A rolled-back app ('warning')
  // still works, and even the unavailable one ('danger') reveals its state only
  // to people who can act on it.
  const showFailureStrip = failureKind !== null && !!canManage;
  const showSeeLogs = showFailureStrip && !!onLogs;
  // Dimming is the danger treatment — manager-only too.
  const showDanger = failureKind === 'danger' && !!canManage;

  const views = app.viewCount ?? 0;
  const wau = app.weeklyActiveUsers ?? 0;
  const metrics = [
    ...(views > 0 ? [{ icon: <EyeIcon width={16} height={13} />, value: formatCount(views), label: 'views' }] : []),
    ...(wau > 0
      ? [
          {
            icon: <UsersThreeIcon width={14} height={14} />,
            value: formatCount(wau),
            label: 'weekly active users',
          },
        ]
      : []),
  ];

  const body = (
    <>
      {/* Reserve room for the ⋯ menu so long names ellipsize instead of sliding under it. */}
      <div className={clsx(s.nameRow, { [s.nameRowMenu]: showManageMenu })}>
        {app.iconUrl && (
          // An admin-uploaded icon (LAB-3238); apps without one keep the plain title row.
          <img className={s.appIcon} src={app.iconUrl} alt="" width={24} height={24} />
        )}
        <h3 className={s.name}>{app.name}</h3>
        {isDraft && <span className={s.draftBadge}>Draft</span>}
        {isDeploying && <span className={s.deployingBadge}>Deploying</span>}
        {isPrivateAiApp(app) && (
          <span className={s.privateBadge} title="Only the owner and people they add can see this app">
            Private
          </span>
        )}
      </div>
      <p className={s.description}>{app.description}</p>
    </>
  );

  // Lives in the bottom block with the tags and author row (not in the body) so
  // it sits at the same level on every card, however many lines the description takes.
  const metricsRow =
    metrics.length > 0 ? (
      <div className={`${nf.details} ${s.metricsRow}`}>
        {metrics.map((m) => (
          <DetailsItem key={m.label} data={m} showIcon showLabel />
        ))}
      </div>
    ) : (
      <p className={s.noMetrics}>No users yet. Be the first in.</p>
    );

  // A direct child of .root, never nested in the card's <Link>/<button> —
  // link-inside-link is invalid HTML and breaks keyboard/SR semantics. It sits
  // above the stretched-link overlay like .actionSlot does.
  const failureStrip = showFailureStrip && (
    <div className={clsx(s.failStrip, { [s.failStripWarning]: failureKind === 'warning' })}>
      <span className={s.failStripLabel}>
        {failureKind === 'warning' ? "Latest deploy didn't ship" : 'Deploy failed'}
      </span>
      {showSeeLogs && (
        <button type="button" className={s.seeLogsButton} onClick={() => onLogs('failure-strip')}>
          See logs
        </button>
      )}
    </div>
  );

  const footer = (
    <div className={s.bottom}>
      <p className={s.envRow}>
        Prod: {aiAppStatusLabel(aiAppTarget(app, 'prod').status)} · Preview:{' '}
        {aiAppStatusLabel(aiAppTarget(app, 'preview').status)}
      </p>
      <AiAppTagChips tags={app.tags} />
      {metricsRow}
      <div className={s.footer}>
        <div className={s.author}>
          {owners.length > 1 ? (
            <AvatarGroup
              attendees={owners.map((owner) => ({ uid: owner.uid, picture: owner.image ?? undefined }))}
              classes={{ root: s.avatarGroup }}
            />
          ) : (
            <img
              className={s.avatar}
              src={(owners[0] ?? app.member).image || getDefaultAvatar((owners[0] ?? app.member).name)}
              alt=""
              width={20}
              height={20}
            />
          )}
          <div className={s.authorText}>
            <p className={s.authorLine}>
              <span className={s.creatorTitle}>by</span>{' '}
              {owners.length <= 1 ? (
                <Link
                  href={`/members/${(owners[0] ?? app.member).uid}`}
                  className={s.creatorLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => handleAuthorClick(e, owners[0] ?? app.member)}
                >
                  {(owners[0] ?? app.member).name}
                </Link>
              ) : owners.length === 2 ? (
                <>
                  <Link
                    href={`/members/${owners[0].uid}`}
                    className={s.creatorLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleAuthorClick(e, owners[0])}
                  >
                    {owners[0].name}
                  </Link>
                  {' and '}
                  <Link
                    href={`/members/${owners[1].uid}`}
                    className={s.creatorLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleAuthorClick(e, owners[1])}
                  >
                    {owners[1].name}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={`/members/${owners[0].uid}`}
                    className={s.creatorLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleAuthorClick(e, owners[0])}
                  >
                    {owners[0].name}
                  </Link>
                  {` +${owners.length - 1}`}
                </>
              )}
            </p>
            <p className={s.deployed}>Last updated {formatAiAppDate(app.updatedAt)}</p>
          </div>
        </div>

        {showDetailsButton && (
          <Button
            size="xxs"
            style="border"
            variant="neutral"
            className={s.detailsButton}
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails();
            }}
            aria-label={`App details for ${app.name}`}
          >
            <DocumentIcon aria-hidden />
            App Details
          </Button>
        )}
      </div>
    </div>
  );

  const actionSlot = showManageMenu && (
    <div className={s.actionSlot}>
      <AppActionsMenu
        app={app}
        onEdit={onEdit}
        onAccess={onAccess}
        onDeployment={onDeployment}
        onLogs={() => onLogs?.('menu')}
        onDelete={onDelete}
      />
    </div>
  );

  if (onSelect) {
    return (
      <article className={clsx(s.root, { [s.rootWithStrip]: showFailureStrip, [s.rootFailed]: showDanger })}>
        {failureStrip}
        <button
          type="button"
          className={s.selectButton}
          onClick={() => {
            handleCardClick();
            onSelect();
          }}
        >
          <div className={s.body}>{body}</div>
          {footer}
        </button>
        {actionSlot}
      </article>
    );
  }

  return (
    <article className={clsx(s.root, { [s.rootWithStrip]: showFailureStrip, [s.rootFailed]: showDanger })}>
      {failureStrip}
      {/* stretchedLink expands the hit area to the whole card (the card can't BE
          the link — the footer holds a nested author link). */}
      <Link href={`/pl-infra/ai-apps/${app.uid}`} className={clsx(s.body, s.stretchedLink)} onClick={handleCardClick}>
        {body}
      </Link>
      {footer}
      {actionSlot}
    </article>
  );
}
