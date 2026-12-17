import type { Tab } from '@/components/common/Tabs';

/** Events page — the two tab rows that exist there today. */
export const eventTabs: Tab[] = [
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Past', value: 'past' },
];

export const eventViewTabs: Tab[] = [
  { label: 'List', value: 'list' },
  { label: 'Calendar', value: 'calendar' },
  { label: 'Map', value: 'map' },
];

/** AI Apps feedback page — Received | Given. */
export const feedbackTabs: Tab[] = [
  { label: 'Received', value: 'received', badge: '12' },
  { label: 'Given', value: 'given', badge: '3' },
];

export type MockTeamPost = {
  uid: string;
  title: string;
  teamName: string;
  posterName: string;
  postedAt: string;
};

export const mockTeamPost: MockTeamPost = {
  uid: 'post-1',
  title: 'Filecoin Onchain Cloud opens its public testnet',
  teamName: 'Filecoin Foundation',
  posterName: 'Maya Chen',
  postedAt: '2 days ago',
};

export const seeAllLinks = [
  { label: 'See all 24 jobs', href: '#jobs' },
  { label: 'See all 9 events', href: '#events' },
  { label: 'See all news', href: '#news' },
];
