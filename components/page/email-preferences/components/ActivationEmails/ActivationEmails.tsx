import React from 'react';

import s from '@/components/page/email-preferences/components/SuggestedCandidatesEmail/SuggestedCandidatesEmail.module.scss';
import { IUserInfo } from '@/types/shared.types';
import { clsx } from 'clsx';
import { Switch } from '@base-ui-components/react/switch';
import { useGetActivationEmailsSetting } from '@/services/members/hooks/useGetActivationEmailsSetting';
import { useUpdateActivationEmailsSetting } from '@/services/members/hooks/useUpdateActivationEmailsSetting';
import { useSettingsAnalytics } from '@/analytics/settings.analytics';

/**
 * Every member's switch for the suggested-action (activation) emails (LAB-3506),
 * the ones "Stop these emails" turns off. Mounting it is what starts the GET.
 */
export const ActivationEmails = ({ userInfo }: { userInfo: IUserInfo }) => {
  const { mutate } = useUpdateActivationEmailsSetting();
  const { data } = useGetActivationEmailsSetting(userInfo.uid);
  const { onActivationEmailsToggleClicked } = useSettingsAnalytics();

  // No data yet (loading, or the read failed): the switch can't show the real
  // state, so it must not offer to change it either.
  const isReady = typeof data?.activationEmailsEnabled === 'boolean';

  const handleChange = (checked: boolean) => {
    if (!userInfo.uid) {
      return;
    }

    mutate({ uid: userInfo.uid, activationEmailsEnabled: checked });

    onActivationEmailsToggleClicked({ activationEmailsEnabled: checked });
  };

  return (
    <div className={s.root}>
      <div className={s.header}>Suggested Actions</div>
      <div className={s.content}>
        <div className={s.toggleSection}>
          <label className={clsx(s.Label, s.toggle)}>
            Suggested-action emails
            <Switch.Root
              className={s.Switch}
              checked={data?.activationEmailsEnabled ?? false}
              disabled={!isReady}
              onCheckedChange={handleChange}
            >
              <Switch.Thumb className={s.Thumb}>
                <div className={s.dot} />
              </Switch.Thumb>
            </Switch.Root>
          </label>
          <div className={s.desc}>
            Occasional emails with one next step for you, like new roles that match you. At most one every 90 days.
          </div>
        </div>
      </div>
    </div>
  );
};
