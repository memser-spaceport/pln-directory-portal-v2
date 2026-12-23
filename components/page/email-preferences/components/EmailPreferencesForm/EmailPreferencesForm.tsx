'use client';

import React, { useEffect, useState } from 'react';
import { IUserInfo } from '@/types/shared.types';
import { useRouter } from 'next/navigation';
import { triggerLoader } from '@/utils/common.utils';
import { ForumDigest } from '@/components/page/email-preferences/components/ForumDigest';
import s from './EmailPreferencesForm.module.scss';
import { Newsletter } from '@/components/page/email-preferences/components/Newsletter';
import { InvestorCommunications } from '@/components/page/email-preferences/components/InvestorCommunications';
import { DemoDayUpdates } from '@/components/page/email-preferences/components/DemoDayUpdates';
import { SuggestedCandidatesEmail } from '@/components/page/email-preferences/components/SuggestedCandidatesEmail';
import { ActivationEmails } from '@/components/page/email-preferences/components/ActivationEmails';
import { CalendarUpdateEmails } from '@/components/page/email-preferences/components/CalendarUpdateEmails';
import { calendarsEmail } from '@/services/events/calendars';
import type { CalendarNotificationsAnswer } from '@/services/events/calendars.types';
import { useCalendarNotificationsAnswer } from '@/services/events/hooks/useCalendarNotificationsAnswer';
import { ForumDigestSettings } from '@/services/forum/hooks/useGetForumDigestSettings';
import { InvestorSettings } from '@/services/members/hooks/useGetInvestorSettings';
import { MemberInvestorSettings } from '@/services/members/hooks/useGetMemberInvestorSettings';
import { DemoDaySubscriptionSettings } from '@/services/members/hooks/useGetDemoDaySubscription';
import { getMemberInfo } from '@/services/members.service';
import { useCurrentUserStore } from '@/services/auth/store';
import { SHOW_SUGGESTED_CANDIDATES_EMAIL } from '@/services/jobs/constants';

interface Props {
  uid: string;
  userInfo: IUserInfo;
  initialData: {
    settings: ForumDigestSettings;
    investorSettings: InvestorSettings;
    memberInvestorSettings?: MemberInvestorSettings;
    demoDaySubscription?: DemoDaySubscriptionSettings;
    memberInfo: Awaited<ReturnType<typeof getMemberInfo>>;
  };
  /** The backend's switch (LAB-3751): there is an Event Calendars card only while it is known that calendars email. */
  calendarNotifications: CalendarNotificationsAnswer;
}

export const EmailPreferencesForm = ({ uid, userInfo, initialData, calendarNotifications }: Props) => {
  const calendarUpdateEmails = calendarsEmail(useCalendarNotificationsAnswer(calendarNotifications));
  // The card comes late when the server could not read the switch, after the browser has looked for the link's hash.
  const [cardIsLate] = useState(!calendarUpdateEmails);
  useEffect(() => {
    if (!cardIsLate || !calendarUpdateEmails || window.location.hash !== '#event-calendars') return;
    document.getElementById('event-calendars')?.scrollIntoView();
  }, [cardIsLate, calendarUpdateEmails]);
  const router = useRouter();
  const { currentUser } = useCurrentUserStore();
  // The digest itself is available to everyone; forum access only controls
  // whether the "Forum activity" content type can be enabled inside it.
  const hasForumAccess = Boolean(currentUser?.rbac?.effectivePermissions.some((p) => p.code === 'forum.read'));
  // Only team leads get the suggested candidates email, so only they get its switch.
  const isTeamLead = (userInfo.leadingTeams ?? []).length > 0;

  useEffect(() => {
    triggerLoader(false);

    function handleNavigate(e: any) {
      const url = e.detail.url;
      triggerLoader(true);

      router.push(url);
      router.refresh();
    }

    document.addEventListener('settings-navigate', handleNavigate);

    return function () {
      document.removeEventListener('settings-navigate', handleNavigate);
    };
  }, [router]);

  return (
    <div className={s.root}>
      <h5 className={s.title}>Email Preferences</h5>
      <ForumDigest userInfo={userInfo} initialData={initialData.settings} hasForumAccess={hasForumAccess} />
      <Newsletter userInfo={userInfo} initialData={initialData.memberInfo} />
      <DemoDayUpdates userInfo={userInfo} initialData={initialData.demoDaySubscription} />
      {calendarUpdateEmails && <CalendarUpdateEmails userInfo={userInfo} />}
      {SHOW_SUGGESTED_CANDIDATES_EMAIL && isTeamLead && <SuggestedCandidatesEmail userInfo={userInfo} />}
      <ActivationEmails userInfo={userInfo} />
      <InvestorCommunications
        userInfo={userInfo}
        initialData={initialData.investorSettings}
        initialMemberInvestorSettings={initialData.memberInvestorSettings}
      />
    </div>
  );
};
