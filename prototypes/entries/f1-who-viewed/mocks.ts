export type TeamViewer = {
  id: string;
  name: string;
  /** "Role · team", the line the Team Members row shows under the name. */
  role: string;
  avatar: string;
  isInvestor: boolean;
  /** Distinct days they opened the team page in the window. One person counts once. */
  visits: number;
  /** Days since their latest visit. */
  lastViewedDaysAgo: number;
};

export const mockTeam = {
  name: 'Acme',
  windowDays: 30,
  /** What the team page shows as empty: the F1 email's "Missing from your team profile". */
  missing: ['Focus areas', 'Events you’re going to', 'Deals for network teams'],
};

export const mockViewers: TeamViewer[] = [
  {
    id: 'daniel-okoye',
    name: 'Daniel Okoye',
    role: 'Partner · Placeholder VC',
    avatar: 'https://i.pravatar.cc/96?img=12',
    isInvestor: true,
    visits: 2,
    lastViewedDaysAgo: 2,
  },
  {
    id: 'sara-lindqvist',
    name: 'Sara Lindqvist',
    role: 'Founder · Fleek',
    avatar: 'https://i.pravatar.cc/96?img=45',
    isInvestor: false,
    visits: 1,
    lastViewedDaysAgo: 6,
  },
  {
    id: 'wei-zhang',
    name: 'Wei Zhang',
    role: 'Protocol Engineer · Filecoin Foundation',
    avatar: 'https://i.pravatar.cc/96?img=59',
    isInvestor: false,
    visits: 1,
    lastViewedDaysAgo: 12,
  },
];

export type FocusArea = { uid: string; title: string };

/** Acme's team record: a new team whose page has the basics and nothing more. */
export const acmeTeam = {
  id: 'acme',
  name: 'Acme',
  shortDescription: 'Verifiable compute for open science datasets.',
  longDescription:
    '<p>Acme runs reproducible research pipelines on decentralized storage, so a dataset and every result computed from it can be checked by anyone.</p>',
  website: 'https://acme.example',
  twitter: 'https://twitter.com/acme',
  fundingStage: { title: 'Seed' },
  isFund: false,
  industryTags: [
    { uid: 'i-acme-1', title: 'Infrastructure' },
    { uid: 'i-acme-2', title: 'Science' },
  ],
  membershipSources: [],
  communityAffiliations: [],
  technologies: [],
};

export const acmeFacts = { foundedYear: 2025, teamSize: '2–10', location: 'Berlin, Germany' };

export const acmeMembers = [
  {
    id: 'acme-1',
    name: 'Maya Chen',
    // Off: there is no Team Lead (2026-12-29), and the production card draws a badge for it.
    teamLead: false,
    skills: [{ uid: 'as1', title: 'Distributed Systems' }],
    teams: [{ id: 'acme', name: 'Acme', role: 'Founder & CEO' }],
  },
  {
    id: 'acme-2',
    name: 'Tom Reyes',
    teamLead: false,
    skills: [{ uid: 'as2', title: 'Rust' }],
    teams: [{ id: 'acme', name: 'Acme', role: 'Engineer' }],
  },
];

/** Acme's followers: the team view's follower stack, which the viewers row sits under. */
export const acmeFollowers = [
  { id: 'f-priya', name: 'Priya Natarajan', role: 'Founder · Lattice Compute', avatar: 'https://i.pravatar.cc/96?img=5' },
  { id: 'f-jonas', name: 'Jonas Weber', role: 'Research Engineer · Filecoin Foundation', avatar: 'https://i.pravatar.cc/96?img=53' },
  { id: 'f-ana', name: 'Ana Ruiz', role: 'Partner · Placeholder VC', avatar: 'https://i.pravatar.cc/96?img=44' },
  { id: 'f-kofi', name: 'Kofi Mensah', role: 'Protocol Engineer · libp2p', avatar: 'https://i.pravatar.cc/96?img=68' },
];
