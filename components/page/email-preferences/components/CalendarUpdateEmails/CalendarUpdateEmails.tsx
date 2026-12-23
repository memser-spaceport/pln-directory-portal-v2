import React from 'react';

import s from '@/components/page/email-preferences/components/SuggestedCandidatesEmail/SuggestedCandidatesEmail.module.scss';
import { IUserInfo } from '@/types/shared.types';
import { clsx } from 'clsx';
import { Switch } from '@base-ui-components/react/switch';
import { useGetCalendarUpdateEmailsSetting } from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';
import { useUpdateCalendarUpdateEmailsSetting } from '@/services/members/hooks/useUpdateCalendarUpdateEmailsSetting';
import { useSettingsAnalytics } from '@/analytics/settings.analytics';

/**
 * The member's switch for the daily calendar update email (LAB-3751), the one its "Unsubscribe" link turns off. The form
 * shows it only while the backend sends those emails. Mounting it is what starts the GET.
 */
export const CalendarUpdateEmails = ({ userInfo }: { userInfo: IUserInfo }) => {
  const { mutate } = useUpdateCalendarUpdateEmailsSetting();
  const { data } = useGetCalendarUpdateEmailsSetting(userInfo.uid);
  const { onCalendarUpdateEmailsToggleClicked } = useSettingsAnalytics();

  // No data yet (loading, or the read failed): the switch can't show the real
  // state, so it must not offer to change it either.
  const isReady = typeof data?.calendarUpdateEmailsEnabled === 'boolean';

  const handleChange = (checked: boolean) => {
    if (!userInfo.uid) {
      return;
    }

    mutate({ uid: userInfo.uid, calendarUpdateEmailsEnabled: checked });

    onCalendarUpdateEmailsToggleClicked({ calendarUpdateEmailsEnabled: checked });
  };

  return (
    <div className={s.root}>
      <div className={s.header}>Event Calendars</div>
      <div className={s.content}>
        <div className={s.toggleSection}>
          <label className={clsx(s.Label, s.toggle)}>
            Calendar updates
            <Switch.Root
              className={s.Switch}
              checked={data?.calendarUpdateEmailsEnabled ?? false}
              disabled={!isReady}
              onCheckedChange={handleChange}
            >
              <Switch.Thumb className={s.Thumb}>
                <div className={s.dot} />
              </Switch.Thumb>
            </Switch.Root>
          </label>
          <div className={s.desc}>
            Daily email when events in your subscribed calendars are added, moved or removed.
          </div>
        </div>
      </div>
    </div>
  );
};
