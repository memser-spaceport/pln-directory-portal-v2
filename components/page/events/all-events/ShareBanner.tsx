'use client';

import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { CheckIcon } from '@/components/icons';
import { JobAlertShell } from '@/components/page/jobs/JobAlertShell';
import { CopyStatus } from '@/components/ui/CopyStatus';
// The job board's filtered-view offer, by its chrome and stylesheet only: JobAlertBanner itself saves an alert.
import ja from '@/components/page/jobs/JobAlertBanner/JobAlertBanner.module.scss';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';

import s from './AllEventsPage.module.scss';

/**
 * The share banner (LAB-3576, ported from the prototype's `ShareViewBanner`): while filters are applied, the job
 * board's filtered-view banner says this view can be shared, and does it in one press. "Embed" opens the Embed dialog;
 * "Copy link" copies Share → Copy link's link. It shows only while filters are applied. The job board's ✕ (LAB-3592)
 * hides it until the filters change. The toolbar's Share menu stays the standing door; this is the moment that teaches
 * it.
 */
export function ShareBanner({
  scope,
  getLink,
  onEmbed,
  onCopied,
  onDismiss,
}: {
  /** What the link holds, in the filters' own words: "Neurotech · Lisbon". */
  scope: string;
  getLink: () => string;
  onEmbed: () => void;
  onCopied: () => void;
  onDismiss: () => void;
}) {
  const { copy, state } = useCopyToClipboard();
  const copyLabel = copyStateLabel(state, 'Copy link', 'Link copied');
  return (
    <div className={s.shareBanner} data-testid="events-share-banner">
      <JobAlertShell onDismiss={onDismiss}>
        <div className={clsx(ja.body, s.shareBannerBody)}>
          <div className={ja.copy}>
            <p className={ja.title}>Share these events with their filters.</p>
            <p className={ja.subtitle}>The link opens this view: {scope}.</p>
          </div>
        </div>
        <div className={clsx(ja.actions, s.shareBannerActions)}>
          <Button
            size="m"
            style="border"
            variant="primary"
            type="button"
            onClick={onEmbed}
            className={s.shareBannerEmbed}
          >
            Embed
          </Button>
          <Button
            size="m"
            type="button"
            onClick={async () => {
              if ((await copy(getLink())) === 'copied') onCopied();
            }}
          >
            {state === 'copied' && <CheckIcon width={16} height={16} />}
            {copyLabel}
          </Button>
          <CopyStatus state={state} label={copyLabel} />
        </div>
      </JobAlertShell>
    </div>
  );
}
