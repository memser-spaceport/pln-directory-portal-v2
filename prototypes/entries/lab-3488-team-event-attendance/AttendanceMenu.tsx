'use client';

import { Menu } from '@base-ui-components/react/menu';

import menu from '@/components/page/home/TeamNews/components/NewsShareMenu/NewsShareMenu.module.scss';

/**
 * COPY of production's owner ⋯ menu on an upcoming card
 * (components/page/member-details/MemberEventsSection/EventCardMenu.tsx): same Base UI menu, trigger, popup and item
 * classes. On the team card it holds one item, "Manage attendance", which opens "Who from <team> is going?" with the
 * team's people on the event checked. Removing a member is unchecking them there, so there is no separate Remove.
 */
export function AttendanceMenu({ eventName, onManage }: { eventName: string; onManage: () => void }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={menu.iconTrigger} aria-label={`Actions for ${eventName}`}>
        <DotsIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={menu.positioner} side="bottom" align="end" sideOffset={6}>
          <Menu.Popup className={menu.popup}>
            <Menu.Item className={menu.item} onClick={onManage}>
              Manage attendance
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

const DotsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="3" cy="8" r="1.5" fill="currentColor" />
    <circle cx="8" cy="8" r="1.5" fill="currentColor" />
    <circle cx="13" cy="8" r="1.5" fill="currentColor" />
  </svg>
);
