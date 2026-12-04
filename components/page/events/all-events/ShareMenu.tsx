'use client';

import clsx from 'clsx';
import { useState, type Ref } from 'react';
import { Menu } from '@base-ui-components/react/menu';

import { CheckIcon, ShareIcon } from '@/components/icons';
import { CopyStatus } from '@/components/ui/CopyStatus';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';

import { EmbedIcon } from './icons';
import page from './AllEventsPage.module.scss';
import s from './ShareMenu.module.scss';

function LinkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M8.5 11.5a3 3 0 0 0 4.24 0l2.3-2.3a3 3 0 1 0-4.24-4.24l-1.1 1.1M11.5 8.5a3 3 0 0 0-4.24 0l-2.3 2.3a3 3 0 1 0 4.24 4.24l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * "Share" after the view switch (LAB-3540 section 0.2): one bordered control, as Filters, that opens "Share this view"
 * with "Copy link" and "Embed on a website". On Base UI's Menu, as the Home news share menu (`NewsShareMenu`), with
 * the jobs ReferMenu's popover look. A press outside or Escape closes it. "Copy link" uses the shared copy hook: it
 * reads "Link copied" for 2 s and keeps the menu open. "Embed on a website" closes it and opens the Embed dialog.
 */
export function ShareMenu({
  getLink,
  onEmbed,
  triggerRef,
}: {
  getLink: () => string;
  onEmbed: () => void;
  /** Share itself: the page gives focus back to it when the Embed dialog closes. */
  triggerRef?: Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const { state, copy } = useCopyToClipboard();
  const copied = state === 'copied';
  const copyLabel = copyStateLabel(state, 'Copy link', 'Link copied');
  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger ref={triggerRef} className={clsx(page.filtersBtn, s.trigger)}>
        <ShareIcon width={16} height={16} aria-hidden />
        Share
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={s.positioner} side="bottom" align="end" sideOffset={8}>
          <Menu.Popup className={s.popup}>
            <div className={s.title}>Share this view</div>
            <Menu.Item
              className={clsx(s.item, copied && s.itemCopied)}
              closeOnClick={false}
              onClick={() => void copy(getLink())}
            >
              {copied ? <CheckIcon width={18} height={18} /> : <LinkIcon />}
              {copyLabel}
            </Menu.Item>
            <Menu.Item className={s.item} onClick={onEmbed}>
              <EmbedIcon />
              Embed on a website
            </Menu.Item>
            <CopyStatus state={state} label={copyLabel} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
