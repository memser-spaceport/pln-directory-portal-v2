// Mock data for the impact-ordered Members and Teams pages.
//
// Both lists start from the existing listing prototypes' mocks (members/, teams/)
// and add only what this proposal needs: when someone joined, which group they
// belong to, and the activity signals the order is built from. Every signal is a
// field production already has or counts somewhere — office-hours bookings
// (`scheduleMeetingCount`), project contributions, IRL gatherings, team lead,
// a team's members / projects / news posts. Nothing here is a new "impact" field.

import { MOCK_MEMBERS as BASE_MEMBERS, type MockListMember } from '../members/mocks';
import { MOCK_TEAMS as BASE_TEAMS, type MockTeamCard } from '../teams/mocks';

/* ───────────────────────── Members ───────────────────────── */

export const MEMBER_GROUPS = ['Founders', 'Builders', 'Investors', 'Operators'] as const;
export type MemberGroup = (typeof MEMBER_GROUPS)[number];

/** What each group is called in "See all N …" — the plural noun, lowercased. */
export const MEMBER_GROUP_NOUN: Record<MemberGroup, string> = {
  Founders: 'founders',
  Builders: 'builders',
  Investors: 'investors',
  Operators: 'operators',
};

export interface ImpactMember extends MockListMember {
  group: MemberGroup;
  joinedDaysAgo: number;
  projects: number;
  gatherings: number;
  region: string;
}

type Extra = Omit<ImpactMember, keyof MockListMember>;

const MEMBER_EXTRA: Record<string, Extra> = {
  'maya-okonkwo': { group: 'Founders', joinedDaysAgo: 410, projects: 4, gatherings: 7, region: 'Europe' },
  'theo-larsson': { group: 'Founders', joinedDaysAgo: 95, projects: 1, gatherings: 1, region: 'Europe' },
  'amara-singh': { group: 'Builders', joinedDaysAgo: 620, projects: 5, gatherings: 4, region: 'Asia' },
  'lucas-moreau': { group: 'Operators', joinedDaysAgo: 1240, projects: 3, gatherings: 12, region: 'Europe' },
  'nadia-haddad': { group: 'Investors', joinedDaysAgo: 300, projects: 0, gatherings: 5, region: 'Middle East' },
  'kenji-watanabe': { group: 'Builders', joinedDaysAgo: 210, projects: 2, gatherings: 0, region: 'Asia' },
  'sofia-rossi': { group: 'Operators', joinedDaysAgo: 530, projects: 2, gatherings: 3, region: 'Europe' },
  'david-chen': { group: 'Builders', joinedDaysAgo: 150, projects: 1, gatherings: 2, region: 'Asia' },
  'olga-petrova': { group: 'Builders', joinedDaysAgo: 380, projects: 3, gatherings: 2, region: 'Europe' },
  'marcus-bell': { group: 'Operators', joinedDaysAgo: 880, projects: 0, gatherings: 14, region: 'North America' },
  'fatima-zahra': { group: 'Founders', joinedDaysAgo: 260, projects: 2, gatherings: 3, region: 'Africa' },
  'james-oneill': { group: 'Builders', joinedDaysAgo: 45, projects: 0, gatherings: 1, region: 'Europe' },
};

function m(
  id: string,
  name: string,
  role: string,
  teamName: string,
  city: string,
  country: string,
  skills: string[],
  extra: Extra & { teamLead?: boolean; meetings?: number; officeHours?: boolean },
): ImpactMember {
  const { teamLead = false, meetings = 0, officeHours = false, ...rest } = extra;
  return {
    id,
    name,
    role,
    mainTeam: { name: teamName, role },
    teams: [{ name: teamName, role, mainTeam: true }],
    location: { city, country },
    teamLead,
    openToWork: false,
    scheduleMeetingCount: meetings,
    officeHours: officeHours ? `https://cal.com/${id}` : null,
    ohStatus: officeHours ? 'OK' : null,
    skills: skills.map((title) => ({ title })),
    ...rest,
  };
}

const NEW_MEMBERS: ImpactMember[] = [
  m('hana-kim', 'Hana Kim', 'Robotics Engineer', 'Lattice Compute', 'Seoul', 'South Korea', ['Robotics', 'C++'], {
    group: 'Builders', joinedDaysAgo: 2, projects: 0, gatherings: 0, region: 'Asia',
  }),
  m('priya-raman', 'Priya Raman', 'Co-founder & CEO', 'Synapse Bio', 'Boston', 'USA', ['Neurotech', 'Fundraising'], {
    group: 'Founders', joinedDaysAgo: 4, projects: 1, gatherings: 0, region: 'North America', teamLead: true, officeHours: true,
  }),
  m('yuki-tanaka', 'Yuki Tanaka', 'Events Lead', 'Protocol Labs', 'Tokyo', 'Japan', ['Events', 'Community'], {
    group: 'Operators', joinedDaysAgo: 9, projects: 0, gatherings: 2, region: 'Asia',
  }),
  m('diego-alvarez', 'Diego Alvarez', 'Founder', 'Cortical Works', 'Mexico City', 'Mexico', ['Neurotech', 'Hardware'], {
    group: 'Founders', joinedDaysAgo: 12, projects: 1, gatherings: 1, region: 'North America', teamLead: true,
  }),
  m('ben-okafor', 'Ben Okafor', 'Principal', 'Meridian Ventures', 'Lagos', 'Nigeria', ['Seed Investing', 'AI'], {
    group: 'Investors', joinedDaysAgo: 20, projects: 0, gatherings: 1, region: 'Africa', officeHours: true, meetings: 2,
  }),
  m('tomas-silva', 'Tomás Silva', 'ML Engineer', 'Helia Systems', 'Porto', 'Portugal', ['ML Infra', 'Python'], {
    group: 'Builders', joinedDaysAgo: 180, projects: 2, gatherings: 1, region: 'Europe',
  }),
  m('rachel-adeyemi', 'Rachel Adeyemi', 'Partner', 'Northlight Capital', 'London', 'UK', ['Series A', 'Infra'], {
    group: 'Investors', joinedDaysAgo: 720, projects: 0, gatherings: 9, region: 'Europe', officeHours: true, meetings: 14,
  }),
  m('clara-weiss', 'Clara Weiss', 'Angel Investor', 'Independent', 'Zurich', 'Switzerland', ['Angel', 'DeSci'], {
    group: 'Investors', joinedDaysAgo: 140, projects: 0, gatherings: 2, region: 'Europe',
  }),
  // Researchers and Protocol Labs support people, so those collections have
  // enough members to read as lists.
  m('leila-nasser', 'Leila Nasser', 'Research Scientist', 'CryptoNet', 'Paris', 'France', ['Cryptography', 'Research'], {
    group: 'Builders', joinedDaysAgo: 470, projects: 3, gatherings: 4, region: 'Europe', officeHours: true, meetings: 6,
  }),
  m('arjun-mehta', 'Arjun Mehta', 'Neuroscience Researcher', 'Synapse Bio', 'Bangalore', 'India', ['Neurotech', 'Research'], {
    group: 'Builders', joinedDaysAgo: 22, projects: 1, gatherings: 0, region: 'Asia',
  }),
  m('ines-duarte', 'Ines Duarte', 'Talent Partner', 'PL Talent', 'Lisbon', 'Portugal', ['Hiring', 'Recruiting'], {
    group: 'Operators', joinedDaysAgo: 560, projects: 0, gatherings: 6, region: 'Europe', officeHours: true, meetings: 18,
  }),
  m('sam-whitfield', 'Sam Whitfield', 'Legal Counsel', 'PL Legal', 'New York', 'USA', ['Legal', 'Token Law'], {
    group: 'Operators', joinedDaysAgo: 830, projects: 0, gatherings: 3, region: 'North America', officeHours: true, meetings: 11,
  }),
  m('grace-liu', 'Grace Liu', 'Program Manager', 'PL Launchpad', 'Singapore', 'Singapore', ['Accelerator', 'Founders'], {
    group: 'Operators', joinedDaysAgo: 310, projects: 1, gatherings: 8, region: 'Asia', officeHours: true, meetings: 7,
  }),
];

export const IMPACT_MEMBERS: ImpactMember[] = [
  ...BASE_MEMBERS.map((b) => ({ ...b, ...MEMBER_EXTRA[b.id] })),
  ...NEW_MEMBERS,
];

/* ───────────────────────── Tiers & collections ───────────────────────── */

/**
 * Impact tiers, in order. A team's tier: PL's own `priority` ranking first, then
 * the portfolio (teams PL has backed), then everyone else. A member takes the
 * tier of their main team.
 */
export const TIERS = ['priority', 'portfolio', 'other'] as const;
export type Tier = (typeof TIERS)[number];

/** Protocol Labs teams whose job is helping other members. */
export const PL_SUPPORT_TEAMS = ['PL Talent', 'PL Legal', 'PL Launchpad', 'Protocol Labs'];

export interface Collection {
  key: string;
  title: string;
  description: string;
}

/** Member collections. A member can be in several, or none. */
export const MEMBER_COLLECTIONS: Collection[] = [
  { key: 'founders', title: 'Founders', description: 'People building a company in the network' },
  { key: 'investors', title: 'Investors', description: 'Funds and angels backing network teams' },
  { key: 'researchers', title: 'Researchers', description: 'Scientists publishing open research' },
  { key: 'pl-support', title: 'Protocol Labs support', description: 'Help with hiring, legal and launching' },
];

export function memberInCollection(x: ImpactMember, key: string): boolean {
  switch (key) {
    case 'founders':
      return x.group === 'Founders';
    case 'investors':
      return x.group === 'Investors';
    case 'researchers':
      return /research/i.test(x.role);
    case 'pl-support':
      return x.group === 'Operators' && PL_SUPPORT_TEAMS.includes(x.mainTeam.name);
    default:
      return false;
  }
}

/**
 * The order. A weighted sum of things a member has *done for others* in the
 * network: office hours they've held, projects they contribute to, gatherings
 * they've attended, and leading a team. It sorts the list and is never drawn —
 * a number next to a person reads as a grade of the person (design lesson 26).
 * The card's fact line shows the working instead.
 */
export function memberActivity(x: ImpactMember): number {
  return x.scheduleMeetingCount * 2 + x.projects * 3 + x.gatherings + (x.teamLead ? 4 : 0);
}

/** The member's main team's tier. Teams outside the directory are "other". */
export function memberTier(x: ImpactMember): Tier {
  const team = IMPACT_TEAMS.find((t) => t.name === x.mainTeam.name || t.alias === x.mainTeam.name);
  return team ? teamTier(team) : 'other';
}

/** Tier first, then what the member has done. */
export function memberImpact(x: ImpactMember): number {
  return (2 - TIERS.indexOf(memberTier(x))) * 1000 + memberActivity(x);
}

/* ───────────────────────── Teams ───────────────────────── */

// The directory's focus areas, in the product's order (events-page-redesign uses
// the same four).
export const FOCUS_AREAS = ['Digital Human Rights', 'Economies & Governance', 'AI & Robotics', 'Neurotech'] as const;
export type FocusArea = (typeof FOCUS_AREAS)[number];

export interface ImpactTeam extends MockTeamCard {
  focusArea: FocusArea;
  joinedDaysAgo: number;
  members: number;
  projects: number;
  postsThisMonth: number;
  /**
   * Production's `ITeam.priority` — PL's own ranking, read behind the
   * `team.priority.read` permission. It decides the order first and is never
   * drawn: an internal tier on an audience's page would be a label nobody is
   * meant to see. Lower = higher priority, missing = unranked.
   */
  priority?: number;
  /** A team PL has backed. Second tier, after priority teams. */
  portfolio?: boolean;
  /** Team collections it belongs to (see TEAM_COLLECTIONS). */
  collections?: string[];
  /** Another name members' profiles use for the team ("OSO"). */
  alias?: string;
}

type TeamExtra = Omit<ImpactTeam, keyof MockTeamCard>;

const TEAM_EXTRA: Record<string, TeamExtra> = {
  'protocol-labs': { focusArea: 'Digital Human Rights', joinedDaysAgo: 2100, members: 184, projects: 22, postsThisMonth: 6, collections: ['pl-support'], priority: 1 },
  'filecoin-foundation': { focusArea: 'Digital Human Rights', joinedDaysAgo: 1500, members: 46, projects: 9, postsThisMonth: 3, priority: 1 },
  libp2p: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1900, members: 31, projects: 6, postsThisMonth: 2, priority: 2 },
  'ipfs-collective': { focusArea: 'Digital Human Rights', joinedDaysAgo: 1950, members: 38, projects: 8, postsThisMonth: 4, priority: 2 },
  drand: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1100, members: 9, projects: 2, postsThisMonth: 1, priority: 3 },
  'fil-builders': { focusArea: 'Economies & Governance', joinedDaysAgo: 600, members: 14, projects: 3, postsThisMonth: 5, portfolio: true, collections: ['startups'] },
  fvm: { focusArea: 'Digital Human Rights', joinedDaysAgo: 800, members: 12, projects: 4, postsThisMonth: 1, priority: 3 },
  lotus: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1700, members: 17, projects: 3, postsThisMonth: 0 },
  'web3-storage': { focusArea: 'Digital Human Rights', joinedDaysAgo: 900, members: 11, projects: 2, postsThisMonth: 2, portfolio: true, collections: ['startups'] },
  ipld: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1800, members: 7, projects: 2, postsThisMonth: 0 },
};

function t(
  id: string,
  name: string,
  shortDescription: string,
  tags: string[],
  extra: TeamExtra,
): ImpactTeam {
  return {
    id,
    name,
    shortDescription,
    industryTags: tags.map((title, i) => ({ uid: `${id}-${i}`, title })),
    ...extra,
  };
}

const NEW_TEAMS: ImpactTeam[] = [
  t('lattice-compute', 'Lattice Compute', 'Verifiable GPU compute for training and serving open models, priced by the job rather than the hour.', ['AI', 'Compute', 'Infrastructure'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 3, members: 6, projects: 1, postsThisMonth: 1, portfolio: true, collections: ['startups'],
  }),
  t('synapse-bio', 'Synapse Bio', 'Open-hardware neural recording kits and a shared dataset for non-invasive brain–computer interface research.', ['Neurotech', 'Hardware', 'Open Science'], {
    focusArea: 'Neurotech', joinedDaysAgo: 6, members: 4, projects: 1, postsThisMonth: 2, portfolio: true, collections: ['startups', 'research'],
  }),
  t('cortical-works', 'Cortical Works', 'Low-cost EEG headsets and signal-processing tools for neurofeedback clinics.', ['Neurotech', 'Medical Devices'], {
    focusArea: 'Neurotech', joinedDaysAgo: 15, members: 5, projects: 0, postsThisMonth: 0, collections: ['startups'],
  }),
  t('oso', 'Open Source Observer', 'Measures the impact of open-source projects so funders can reward what is actually used.', ['Data & Analytics', 'Public Goods'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 25, members: 8, projects: 3, postsThisMonth: 3, portfolio: true, alias: 'OSO', collections: ['startups'],
  }),
  t('helia-systems', 'Helia Systems', 'Edge inference for autonomous robots, with model updates distributed peer to peer.', ['Robotics', 'Edge Compute', 'AI'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 260, members: 12, projects: 3, postsThisMonth: 2, portfolio: true, collections: ['startups'],
  }),
  t('driftless-labs', 'Driftless Labs', 'Agent memory that lives in content-addressed storage, so agents can share what they learn.', ['AI', 'Storage'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 95, members: 3, projects: 1, postsThisMonth: 1, portfolio: true, collections: ['startups'],
  }),
  t('spark-protocol', 'Spark Protocol', 'Retrieval checks for Filecoin storage providers, paid out on-chain to the nodes that prove them.', ['DeFi', 'Storage', 'Incentives'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 340, members: 10, projects: 2, postsThisMonth: 1, collections: ['startups'], priority: 3,
  }),
  t('hypercerts', 'Hypercerts Foundation', 'A standard for recording and funding positive impact, used by retroactive public-goods rounds.', ['Public Goods', 'Governance'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 700, members: 9, projects: 2, postsThisMonth: 2, priority: 2,
  }),
  t('cryptonet', 'CryptoNet', 'Research lab for the cryptography and verifiable computation behind Filecoin.', ['Cryptography', 'Research'], {
    focusArea: 'Digital Human Rights', joinedDaysAgo: 1400, members: 21, projects: 7, postsThisMonth: 2, priority: 2, collections: ['research'],
  }),
  t('pl-research-collective', 'PL Research Collective', 'Grants, fellowships and open problems for researchers working on the network.', ['Research', 'Public Goods'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 520, members: 15, projects: 4, postsThisMonth: 1, collections: ['research'],
  }),
  t('meridian-ventures', 'Meridian Ventures', 'Seed fund for open-source infrastructure and AI teams across Africa and Europe.', ['Seed Investing', 'AI'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 300, members: 4, projects: 0, postsThisMonth: 1, collections: ['funds'],
  }),
  t('northlight-capital', 'Northlight Capital', 'Series A fund for decentralised storage, compute and data networks.', ['Series A', 'Infrastructure'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 720, members: 6, projects: 0, postsThisMonth: 2, collections: ['funds'],
  }),
  t('pl-talent', 'PL Talent', 'Hiring help for network teams: role scoping, candidate intros and a shared talent pool.', ['Hiring', 'Community'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 1300, members: 8, projects: 1, postsThisMonth: 3, collections: ['pl-support'],
  }),
  t('pl-legal', 'PL Legal', 'Office hours on entity setup, token law and contracts for teams in the network.', ['Legal'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 1250, members: 5, projects: 0, postsThisMonth: 1, collections: ['pl-support'],
  }),
  t('pl-launchpad', 'PL Launchpad', 'A residency that takes new founders and engineers from first commit to shipped.', ['Accelerator', 'Education'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 980, members: 12, projects: 2, postsThisMonth: 4, priority: 3, collections: ['pl-support'],
  }),
];

/** Team collections. A team can be in several, or none. */
export const TEAM_COLLECTIONS: Collection[] = [
  { key: 'startups', title: 'Founder-led startups', description: 'Companies building products in the network' },
  { key: 'funds', title: 'Investment funds', description: 'Funds backing network teams' },
  { key: 'research', title: 'Research labs', description: 'Labs publishing open research' },
  { key: 'pl-support', title: 'Protocol Labs support', description: 'Teams that help you hire, launch and stay legal' },
];

export function teamTier(x: ImpactTeam): Tier {
  if (x.priority) return 'priority';
  if (x.portfolio) return 'portfolio';
  return 'other';
}

/**
 * Inactive teams (Saturn, SourceCred) are left out of this proposal: whether a
 * wound-down team belongs in an impact order is its own question, and the teams
 * entry already prototypes their state.
 */
export const IMPACT_TEAMS: ImpactTeam[] = [
  ...BASE_TEAMS.filter((b) => !b.inactive && TEAM_EXTRA[b.id]).map((b) => ({ ...b, ...TEAM_EXTRA[b.id] })),
  ...NEW_TEAMS,
];

/** Priority teams first (by their rank), portfolio next, others last; activity inside each. */
export function teamImpact(x: ImpactTeam): number {
  const tier = x.priority ? 10000 + (4 - x.priority) * 1000 : x.portfolio ? 5000 : 0;
  return tier + x.members + x.projects * 4 + x.postsThisMonth * 3;
}

/* ───────────────────────── Shared ───────────────────────── */

/** "this month" on the shelf is the newsfeed's own 30-day window. */
export const NEW_WINDOW_DAYS = 30;

export function joinedLabel(days: number): string {
  if (days === 0) return 'Joined today';
  if (days === 1) return 'Joined yesterday';
  if (days < 7) return `Joined ${days} days ago`;
  if (days < 14) return 'Joined last week';
  if (days <= NEW_WINDOW_DAYS) return `Joined ${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `Joined ${Math.round(days / 30)} months ago`;
  const y = Math.floor(days / 365);
  return `Member for ${y} ${y === 1 ? 'year' : 'years'}`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The card's fact line: why this member sits where they do, in at most two
 * facts. A member who joined inside the window leads with that instead — on a
 * list ordered by what people have done, "new" is the reason a short record is
 * short.
 */
export function memberFacts(x: ImpactMember): string[] {
  if (x.joinedDaysAgo <= NEW_WINDOW_DAYS) return [joinedLabel(x.joinedDaysAgo)];
  const facts: string[] = [];
  if (x.scheduleMeetingCount > 0) facts.push(plural(x.scheduleMeetingCount, 'office hour') + ' held');
  if (x.projects > 0) facts.push(plural(x.projects, 'project'));
  if (x.gatherings > 0) facts.push(plural(x.gatherings, 'gathering'));
  return facts.length ? facts.slice(0, 2) : [joinedLabel(x.joinedDaysAgo)];
}

export function teamFacts(x: ImpactTeam): string[] {
  if (x.joinedDaysAgo <= NEW_WINDOW_DAYS) return [joinedLabel(x.joinedDaysAgo)];
  const facts = [plural(x.members, 'member')];
  if (x.projects > 0) facts.push(plural(x.projects, 'project'));
  else if (x.postsThisMonth > 0) facts.push(`${plural(x.postsThisMonth, 'post')} this month`);
  return facts;
}
