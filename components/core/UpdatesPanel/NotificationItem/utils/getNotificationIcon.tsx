import React from 'react';
import { PushNotification } from '@/types/push-notifications.types';
import {
  AiAppsIcon,
  DemoDayIcon,
  EventIcon,
  ForumIcon,
  GantryIcon,
  NewsIcon,
  SystemIcon,
  OfficeHoursIcon,
} from '@/components/core/UpdatesPanel/icons';

export function getNotificationIcon(notification: PushNotification) {
  switch (notification.category) {
    case 'DEMO_DAY_LIKE':
    case 'DEMO_DAY_CONNECT':
    case 'DEMO_DAY_ANNOUNCEMENT':
    case 'DEMO_DAY_INVEST':
    case 'DEMO_DAY_REFERRAL':
    case 'DEMO_DAY_FEEDBACK':
      return <DemoDayIcon />;
    case 'EVENT':
    case 'IRL_GATHERING':
      return <EventIcon />;
    case 'FORUM_POST':
    case 'FORUM_REPLY':
    case 'GUIDE_POST':
    case 'GUIDE_REPLY':
      return <ForumIcon />;
    case 'GANTRY':
      return <GantryIcon />;
    case 'TEAM_NEWS':
      return <NewsIcon />;
    case 'AI_APP':
      return <AiAppsIcon />;
    case 'OFFICE_HOURS_REQUEST':
      return <OfficeHoursIcon />;
    case 'NEW_FEATURE':
    case 'SYSTEM':
    default:
      return <SystemIcon />;
  }
}
