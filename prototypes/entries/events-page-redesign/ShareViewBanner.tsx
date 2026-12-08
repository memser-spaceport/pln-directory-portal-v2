'use client';

import { Button } from '@/components/common/Button';
import { CheckIcon } from '@/components/icons';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';
// The job board's filtered-view offer (JobAlertBanner in JobAlertShell), imported by class: the
// banner itself saves an alert through react-query, so only its chrome and stylesheet come across.
import { JobAlertShell } from '@/components/page/jobs/JobAlertShell';
import ja from '@/components/page/jobs/JobAlertBanner/JobAlertBanner.module.scss';

import s from './EventsPageRedesignPrototype.module.scss';

/**
 * 2026-12-08 sync: "what's not clear is you're copying this view based on the filter … similar to
 * the job board": when you filter the board it offers a job alert for that filter combo. Here, once
 * a filter is applied, the same banner says the filtered view can be shared, and does it in one
 * press. The toolbar's Share menu stays the standing door; this is the moment that teaches it.
 * No ✕, as production's banner passes none: it stands only while filters are applied.
 */
export function ShareViewBanner({
  scope,
  href,
  onEmbed,
}: {
  /** What the link holds, in the filters' own words ("Neurotech · Lisbon"). */
  scope: string;
  href: () => string;
  onEmbed: () => void;
}) {
  const { copy, state } = useCopyToClipboard();
  return (
    <div className={s.shareBanner}>
      <JobAlertShell>
        <div className={ja.body}>
          <div className={ja.copy}>
            <p className={ja.title}>Share these events with their filters.</p>
            <p className={ja.subtitle}>The link opens this view: {scope}.</p>
          </div>
        </div>
        <div className={ja.actions}>
          <Button size="m" style="border" variant="primary" type="button" onClick={onEmbed} className={s.shareBannerEmbed}>
            Embed
          </Button>
          <Button size="m" type="button" onClick={() => copy(href())} aria-live="polite">
            {state === 'copied' && <CheckIcon width={16} height={16} />}
            {copyStateLabel(state, 'Copy link', 'Link copied')}
          </Button>
        </div>
      </JobAlertShell>
    </div>
  );
}
