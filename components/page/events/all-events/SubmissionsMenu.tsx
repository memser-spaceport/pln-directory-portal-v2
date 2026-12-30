'use client';

import clsx from 'clsx';
import { Menu } from '@base-ui-components/react/menu';
import Link from 'next/link';
import type { ComponentProps } from 'react';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import btn from '@/components/common/Button/Button.module.scss';
import { ChevronDownIcon } from '@/components/icons';
import { EVENTS_MINE_PATH } from '@/utils/events-submit';

import page from './AllEventsPage.module.scss';
import { ListIcon, PlusGlyph } from './icons';
import menu from './ShareMenu.module.scss';
import s from './SubmissionsMenu.module.scss';

/**
 * On Space, Base UI runs an item's `onClick` without a click on its link: the menu would close and open nothing. A real
 * click does both.
 */
const followOnSpace: ComponentProps<typeof Menu.Item>['onKeyUp'] = (event) => {
  if (event.key !== ' ') return;
  event.preventBaseUIHandler();
  event.currentTarget.click();
};

/**
 * "Submissions" (LAB-3823, the prototype of 2026-12-29): the page's one filled primary button, in the sticky bars, for
 * "Submit an event" and "My submissions". For a signed-in member with events submitted in LabOS; both open in the same
 * tab. On Base UI's Menu, with the Share menu's popover. Below 430px it is a plus and an arrow, still named
 * "Submissions".
 */
export function SubmissionsMenu({ submitHref, className }: { submitHref: string; className?: string }) {
  const analytics = useEventsAnalytics();
  return (
    <Menu.Root modal={false} onOpenChange={(open) => open && analytics.onEventsSubmissionsMenuOpened()}>
      <Menu.Trigger
        className={clsx(btn.root, btn.small, btn.fill, btn.primary, page.btn, s.trigger, className)}
        aria-label="Submissions"
      >
        <span className={s.label}>Submissions</span>
        <PlusGlyph className={s.plus} />
        <ChevronDownIcon width={14} height={14} aria-hidden className={s.chevron} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={menu.positioner} side="bottom" align="end" sideOffset={8}>
          <Menu.Popup className={clsx(menu.popup, s.popup)}>
            <Menu.Item
              className={clsx(menu.item, s.item)}
              onClick={() => analytics.onSubmitEventButtonClicked()}
              onKeyUp={followOnSpace}
              render={<a href={submitHref} />}
            >
              <PlusGlyph />
              Submit an event
            </Menu.Item>
            <Menu.Item
              className={clsx(menu.item, s.item)}
              onClick={() => analytics.onEventsMySubmissionsClicked()}
              onKeyUp={followOnSpace}
              render={<Link href={EVENTS_MINE_PATH} prefetch={false} />}
            >
              <ListIcon />
              My submissions
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
