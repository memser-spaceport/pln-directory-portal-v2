// Mock data for the Members and Teams pages with groups.
//
// Both lists start from the existing listing prototypes' mocks (members/, teams/)
// and add only what this proposal needs: when someone joined, which group they
// belong to, a team's production `priority` (the Default order), and the
// counts the summaries and "why follow" lines use. Nothing here is a new field.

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
 * Impact tiers, in order: the portfolio (teams PL has backed), then everyone
 * else. A member takes the tier of their main team. Option A only: the Default
 * order inside each tier is the team's `priority` (see teamRank).
 */
export const TIERS = ['portfolio', 'other'] as const;
export type Tier = (typeof TIERS)[number];

/**
 * The review condition: a signed-out visitor has no "you", so no closeness
 * reasons.
 */
export interface ViewCtx {
  signedIn: boolean;
}
export const DEFAULT_CTX: ViewCtx = { signedIn: true };

/** Protocol Labs teams whose job is helping other members. */
export const PL_SUPPORT_TEAMS = ['PL Talent', 'PL Legal', 'PL Launchpad', 'Protocol Labs'];

export interface Collection {
  key: string;
  title: string;
  /**
   * The collection's rule, for the review. Not drawn on the page: Anuj's
   * review (2026-12-11), "These sub-texts are still not great. Maybe we drop
   * it in the first iteration?"
   */
  description: string;
}

/**
 * Member collections, derived from fields production already has — nobody
 * fills anything in (grill Q6/Q11, 2026-12-09). An admin override would cover
 * edge cases; not modelled here. A member can be in several: a founder whose
 * startup is also a research team is in both. Each description states its
 * rule, so the review can challenge it.
 */
export const MEMBER_COLLECTIONS: Collection[] = [
  { key: 'founders', title: 'Founders', description: 'Startup team leads, and anyone with founder in their role' },
  { key: 'investors', title: 'Investors', description: 'Anyone with an investor profile, or working at a fund' },
  { key: 'researchers', title: 'Researchers', description: 'Research in their role, or on a research team' },
  // "PL Staff" (Anuj's review, 2026-12-11, on "Protocol Labs support"): the
  // people who work at Protocol Labs, so anyone whose main team is a PL team.
  { key: 'pl-support', title: 'PL Staff', description: 'Anyone whose main team is a Protocol Labs team' },
];

/** The member's main team in the directory, by name or alias. */
export const teamOf = (x: ImpactMember) =>
  IMPACT_TEAMS.find((t) => t.name === x.mainTeam.name || t.alias === x.mainTeam.name);
const teamIn = (x: ImpactMember, key: string) => {
  const team = teamOf(x);
  return !!team && teamInCollection(team, key);
};

export function memberInCollection(x: ImpactMember, key: string): boolean {
  switch (key) {
    case 'founders':
      return (x.teamLead && teamIn(x, 'startups')) || /founder/i.test(x.role);
    case 'investors':
      return !!MEMBER_SIGNALS[x.id]?.invests || teamIn(x, 'funds');
    case 'researchers':
      return /research/i.test(x.role) || teamIn(x, 'research');
    case 'pl-support':
      return PL_SUPPORT_TEAMS.includes(x.mainTeam.name);
    default:
      return false;
  }
}

/**
 * Production's members "Investors" filter types (`investorType`): an angel has
 * an investor profile of their own; a fund investor works at a fund team.
 */
export function memberInvestorTypes(x: ImpactMember): string[] {
  const types: string[] = [];
  if (MEMBER_SIGNALS[x.id]?.invests) types.push('ANGEL');
  if (teamIn(x, 'funds')) types.push('FUND');
  return types;
}

/**
 * Production's team `fundingStage` ("Company Stage" filter), for the mock
 * teams that are companies. Foundations, labs, funds and PL support teams have
 * none, as they would in the directory.
 */
export const TEAM_STAGE: Record<string, string> = {
  'lattice-compute': 'Seed',
  'synapse-bio': 'Pre-Seed',
  'cortical-works': 'Seed',
  oso: 'Series A',
  'helia-systems': 'Series A',
  'driftless-labs': 'Pre-Seed',
  'spark-protocol': 'Seed',
  'fil-builders': 'Seed',
  'web3-storage': 'Series B',
};

/** The member's main team's tier. Teams outside the directory are "other". */
export function memberTier(x: ImpactMember): Tier {
  const team = teamOf(x);
  return team ? teamTier(team) : 'other';
}

/** Unranked teams go last. */
const UNRANKED = 99;

/**
 * Default order (Anuj, 2026-12-11): members by their main team's priority,
 * then by name. Activity points are left out for now.
 */
export function memberRank(x: ImpactMember): number {
  return teamOf(x)?.priority ?? UNRANKED;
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
  /** A team PL has backed. First tier in option A. */
  portfolio?: boolean;
  /**
   * Production's `ITeam.priority`, PL's own ranking (lower first, missing last).
   * It is the Default order, as on the live Teams page today, and is never drawn.
   */
  priority?: number;
  /** Hand-set collections: funds and Protocol Labs support (see TEAM_COLLECTIONS). */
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
  'fil-builders': { focusArea: 'Economies & Governance', joinedDaysAgo: 600, members: 14, projects: 3, postsThisMonth: 5, portfolio: true },
  fvm: { focusArea: 'Digital Human Rights', joinedDaysAgo: 800, members: 12, projects: 4, postsThisMonth: 1, priority: 3 },
  lotus: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1700, members: 17, projects: 3, postsThisMonth: 0 },
  'web3-storage': { focusArea: 'Digital Human Rights', joinedDaysAgo: 900, members: 11, projects: 2, postsThisMonth: 2, portfolio: true },
  ipld: { focusArea: 'Digital Human Rights', joinedDaysAgo: 1800, members: 7, projects: 2, postsThisMonth: 0 },
};

/**
 * Real logos from the Directory's own image store (user ask, 2026-12-09), the
 * same files the explore-pl-network entry uses. Real teams get their own;
 * made-up teams borrow a network team's mark so the rows read like the live
 * directory instead of a wall of initials. Teams with a local svg in the
 * teams mock (libp2p, IPFS, drand, FVM, IPLD) keep it.
 */
const BLOB = 'https://xmwhmjwf0rjrrlhw.public.blob.vercel-storage.com';
/** These files are white marks on transparent, made for dark grounds. */
export const isWhiteMarkLogo = (src?: string | null) => !!src && src.startsWith(BLOB);
const TEAM_LOGOS: Record<string, string> = {
  // Real teams
  'protocol-labs': `${BLOB}/pl-1-128x128.webp`,
  'filecoin-foundation': `${BLOB}/filecoinfoundation-1-128x128.webp`,
  'fil-builders': `${BLOB}/filbuilders-2-128x128.webp`,
  'web3-storage': `${BLOB}/storacha-1-128x128.webp`,
  lotus: `${BLOB}/filoz-1-128x128.webp`,
  'spark-protocol': `${BLOB}/spark-1-128x128.webp`,
  hypercerts: `${BLOB}/hypercerts-1-128x128.webp`,
  oso: `${BLOB}/Open%20Source%20Observer%20-%20White.svg`,
  cryptonet: `${BLOB}/cryptoeconlab-1-128x128.webp`,
  // Made-up teams, borrowed marks
  'lattice-compute': `${BLOB}/atlascomputing-1-128x128.webp`,
  'synapse-bio': `${BLOB}/e11bio-1-128x128.webp`,
  'cortical-works': `${BLOB}/forestneurotech-1-128x128.webp`,
  'helia-systems': `${BLOB}/bitrobotnetwork-1-128x128.webp`,
  'driftless-labs': `${BLOB}/memex-1-128x128.webp`,
  'meridian-ventures': `${BLOB}/spacemeridian-1-128x128.webp`,
  'northlight-capital': `${BLOB}/allocapital-1-128x128.webp`,
  'pl-research-collective': `${BLOB}/probelab-1-128x128.webp`,
  'pl-talent': `${BLOB}/talentprotocol-1-128x128.webp`,
  'pl-legal': `${BLOB}/plc-1-128x128.webp`,
  'pl-launchpad': `${BLOB}/plvs-1-128x128.webp`,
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
    focusArea: 'AI & Robotics', joinedDaysAgo: 3, members: 6, projects: 1, postsThisMonth: 1, portfolio: true,
  }),
  t('synapse-bio', 'Synapse Bio', 'Open-hardware neural recording kits and a shared dataset for non-invasive brain–computer interface research.', ['Neurotech', 'BCI', 'Hardware', 'Open Science'], {
    focusArea: 'Neurotech', joinedDaysAgo: 6, members: 4, projects: 1, postsThisMonth: 2, portfolio: true,
  }),
  t('cortical-works', 'Cortical Works', 'Low-cost EEG headsets and signal-processing tools for neurofeedback clinics.', ['Neurotech', 'BCI', 'Medical Devices'], {
    focusArea: 'Neurotech', joinedDaysAgo: 15, members: 5, projects: 0, postsThisMonth: 0,
  }),
  t('oso', 'Open Source Observer', 'Measures the impact of open-source projects so funders can reward what is actually used.', ['Data & Analytics', 'Public Goods'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 25, members: 8, projects: 3, postsThisMonth: 3, portfolio: true, alias: 'OSO',
  }),
  t('helia-systems', 'Helia Systems', 'Edge inference for autonomous robots, with model updates distributed peer to peer.', ['Robotics', 'Edge Compute', 'AI'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 260, members: 12, projects: 3, postsThisMonth: 2, portfolio: true,
  }),
  t('driftless-labs', 'Driftless Labs', 'Agent memory that lives in content-addressed storage, so agents can share what they learn.', ['AI', 'Storage'], {
    focusArea: 'AI & Robotics', joinedDaysAgo: 95, members: 3, projects: 1, postsThisMonth: 1, portfolio: true,
  }),
  t('spark-protocol', 'Spark Protocol', 'Retrieval checks for Filecoin storage providers, paid out on-chain to the nodes that prove them.', ['DeFi', 'Storage', 'Incentives'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 340, members: 10, projects: 2, postsThisMonth: 1, priority: 3,
  }),
  t('hypercerts', 'Hypercerts Foundation', 'A standard for recording and funding positive impact, used by retroactive public-goods rounds.', ['Public Goods', 'Governance'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 700, members: 9, projects: 2, postsThisMonth: 2, priority: 2,
  }),
  t('cryptonet', 'CryptoNet', 'Research lab for the cryptography and verifiable computation behind Filecoin.', ['Cryptography', 'Frontier Tech', 'Research'], {
    focusArea: 'Digital Human Rights', joinedDaysAgo: 1400, members: 21, projects: 7, postsThisMonth: 2, priority: 2,
  }),
  t('pl-research-collective', 'PL Research Collective', 'Grants, fellowships and open problems for researchers working on the network.', ['DeSci', 'Research', 'Public Goods'], {
    focusArea: 'Economies & Governance', joinedDaysAgo: 520, members: 15, projects: 4, postsThisMonth: 1,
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

/** Startups: a funding stage from Pre-seed to Series E (Anuj, 2026-12-11). */
export const STARTUP_STAGES = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E'];
/** Research teams: any of these tags (Anuj, 2026-12-11). */
export const RESEARCH_TAGS = ['DeSci', 'Frontier Tech', 'BCI'];

/** Team collections. A team can be in several, or none. */
export const TEAM_COLLECTIONS: Collection[] = [
  { key: 'startups', title: 'Startups', description: 'Teams from Pre-seed to Series E' },
  { key: 'funds', title: 'Investment funds', description: 'Funds backing network teams' },
  { key: 'research', title: 'Research teams', description: 'Teams tagged DeSci, Frontier Tech or BCI' },
  { key: 'pl-support', title: 'Protocol Labs support', description: 'Teams that help you hire, launch and stay legal' },
];

/** Startups and research teams come from stage and tags; the rest are hand-set. */
export function teamInCollection(x: ImpactTeam, key: string): boolean {
  if (key === 'startups') return STARTUP_STAGES.includes(TEAM_STAGE[x.id]);
  if (key === 'research') return (x.industryTags ?? []).some((t) => RESEARCH_TAGS.includes(t.title));
  return (x.collections ?? []).includes(key);
}

export function teamTier(x: ImpactTeam): Tier {
  return x.portfolio ? 'portfolio' : 'other';
}

/**
 * Inactive teams (Saturn, SourceCred) are left out of this proposal: whether a
 * wound-down team belongs in an impact order is its own question, and the teams
 * entry already prototypes their state.
 */
export const IMPACT_TEAMS: ImpactTeam[] = [
  ...BASE_TEAMS.filter((b) => !b.inactive && TEAM_EXTRA[b.id]).map((b) => ({ ...b, ...TEAM_EXTRA[b.id] })),
  ...NEW_TEAMS,
].map((x) => (TEAM_LOGOS[x.id] ? { ...x, logo: TEAM_LOGOS[x.id] } : x));

/** Default order: the team's priority, as on the live Teams page; then by name. */
export function teamRank(x: ImpactTeam): number {
  return x.priority ?? UNRANKED;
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

/* ───────────────────────── Why follow ───────────────────────── */

/**
 * Who is looking. "Near you" depends on the viewer, so the prototype fixes one:
 * a founder at Driftless Labs (AI & Robotics), based in Lisbon, going to FIL
 * Lisbon. Every field is one production has on the signed-in member.
 */
export const VIEWER = {
  label: 'a founder at Driftless Labs, Lisbon',
  team: 'Driftless Labs',
  city: 'Lisbon',
  focusArea: 'AI & Robotics' as FocusArea,
  event: 'FIL Lisbon',
};

/**
 * The four kinds of reason, in the order a card picks them: closeness to the
 * viewer, then what they can do for the viewer, then momentum, then what they
 * are known for. One line per card — the first kind that has something to say.
 */
export type ReasonKind = 'near' | 'offer' | 'momentum' | 'known';
export interface Reason {
  kind: ReasonKind;
  text: string;
  /** Overrides the kind's icon: office-hours topics take the booking calendar. */
  icon?: 'calendar';
}

/** A credibility mark for the card's corner. `tier` marks repeat the A grid's headings. */
export interface Mark {
  label: string;
  tier?: boolean;
  /** The collection this mark names: it drops when that collection's pill is chosen. */
  collection?: string;
}

/**
 * Signals behind the reasons. Each is a production field: `ohHelpWith`,
 * `investorProfile` (stages, cheque), `openToWork`, `isSpeaker` / `isHost`,
 * event guests, `projectContributions`. Members not listed have none.
 */
interface MemberSignals {
  helpsWith?: string[];
  invests?: { stage: string; cheque: string };
  openToWork?: boolean;
  speaker?: string;
  host?: string;
  going?: string;
  contributes?: string;
}

const MEMBER_SIGNALS: Record<string, MemberSignals> = {
  'maya-okonkwo': { helpsWith: ['GPU pricing', 'fundraising'], going: 'FIL Lisbon', speaker: 'FIL Lisbon' },
  'theo-larsson': { contributes: 'Agent memory SDK' },
  'amara-singh': { contributes: 'Lotus', speaker: 'FIL Dev Summit' },
  'lucas-moreau': { helpsWith: ['product strategy', 'roadmaps'], contributes: 'IPFS' },
  'nadia-haddad': { invests: { stage: 'Seed', cheque: '$100–500k' } },
  'kenji-watanabe': { contributes: 'drand' },
  'sofia-rossi': { helpsWith: ['design reviews'], going: 'FIL Lisbon' },
  'david-chen': { contributes: 'Spark Protocol' },
  'olga-petrova': { openToWork: true, contributes: 'OSO metrics' },
  'marcus-bell': { host: 'Builder Breakfast · Austin' },
  'fatima-zahra': { helpsWith: ['edge inference', 'robotics hiring'] },
  'james-oneill': { openToWork: true },
  'hana-kim': {},
  'priya-raman': { helpsWith: ['BCI research', 'fundraising'] },
  'yuki-tanaka': { host: 'FIL Tokyo' },
  'diego-alvarez': {},
  'ben-okafor': { invests: { stage: 'Seed', cheque: '$50–250k' } },
  'tomas-silva': { helpsWith: ['ML infra'], contributes: 'Helia runtime' },
  'rachel-adeyemi': { invests: { stage: 'Series A', cheque: '$1–3M' }, speaker: 'FIL Dev Summit' },
  'clara-weiss': { invests: { stage: 'Pre-seed', cheque: '$25–100k' }, going: 'FIL Lisbon' },
  'leila-nasser': { helpsWith: ['zk proofs', 'cryptography reviews'], speaker: 'FIL Dev Summit' },
  'arjun-mehta': { contributes: 'Open EEG dataset' },
  'ines-duarte': { helpsWith: ['hiring', 'role scoping'] },
  'sam-whitfield': { helpsWith: ['entity setup', 'token law'] },
  'grace-liu': { helpsWith: ['launch plans'], host: 'PL Launchpad · Singapore' },
};

const AREA_OF_TEAM = (name: string) =>
  IMPACT_TEAMS.find((t) => t.name === name || t.alias === name)?.focusArea;

export function memberReason(x: ImpactMember, ctx: ViewCtx = DEFAULT_CTX): Reason {
  const sig = MEMBER_SIGNALS[x.id] ?? {};
  // Closeness: your team, same city, same event, same focus area. Signed out
  // there is no "you", so the card falls through to its next reason.
  const near = ctx.signedIn;
  if (near && x.mainTeam.name === VIEWER.team) return { kind: 'near', text: 'On your team' };
  if (near && x.location.city === VIEWER.city) return { kind: 'near', text: `In ${VIEWER.city}, like you` };
  if (near && sig.going === VIEWER.event) return { kind: 'near', text: `Going to ${VIEWER.event}, like you` };
  // What they can do for you.
  if (sig.invests) return { kind: 'offer', text: `Invests · ${sig.invests.stage} · ${sig.invests.cheque}` };
  // The card's "Available to connect" badge already says they hold office
  // hours; the tag says only what it can't: what to ask them about.
  if (sig.helpsWith?.length)
    return { kind: 'offer', text: `Ask about ${sig.helpsWith.join(', ')}`, icon: 'calendar' };
  if (sig.openToWork) return { kind: 'offer', text: 'Open to work' };
  if (near && AREA_OF_TEAM(x.mainTeam.name) === VIEWER.focusArea && x.mainTeam.name !== VIEWER.team)
    return { kind: 'near', text: `Works on ${VIEWER.focusArea}, like you` };
  // Momentum.
  if (x.joinedDaysAgo <= NEW_WINDOW_DAYS) return { kind: 'momentum', text: joinedLabel(x.joinedDaysAgo) };
  // Known for.
  if (sig.contributes) return { kind: 'known', text: `Contributes to ${sig.contributes}` };
  if (sig.host) return { kind: 'known', text: `Hosts ${sig.host}` };
  return { kind: 'known', text: x.skills.map((sk) => sk.title).join(' · ') };
}

export function memberMark(x: ImpactMember): Mark | null {
  const sig = MEMBER_SIGNALS[x.id] ?? {};
  // Investors first (user ask, 2026-12-09): the mark a founder scans for.
  if (memberInCollection(x, 'investors')) return { label: 'Investor', collection: 'investors' };
  if (sig.speaker) return { label: 'Speaker' };
  if (sig.host) return { label: 'Host' };
  return null;
}

interface TeamSignals {
  hiring?: number;
  raising?: string;
  asks?: string;
  maintains?: string;
  fundFocus?: string;
  going?: boolean;
}

const TEAM_SIGNALS: Record<string, TeamSignals> = {
  'protocol-labs': { hiring: 6, maintains: 'IPFS and libp2p' },
  'filecoin-foundation': { hiring: 2, maintains: 'Filecoin' },
  libp2p: { maintains: 'libp2p' },
  'ipfs-collective': { maintains: 'IPFS', going: true },
  drand: { maintains: 'the drand beacon' },
  'fil-builders': { going: true },
  fvm: { maintains: 'the FVM' },
  lotus: { maintains: 'Lotus' },
  'web3-storage': { hiring: 1 },
  ipld: { maintains: 'IPLD' },
  'lattice-compute': { raising: 'Seed', asks: 'design partners' },
  'synapse-bio': { raising: 'Pre-seed' },
  'cortical-works': { asks: 'clinical pilots' },
  oso: { hiring: 2 },
  'helia-systems': { hiring: 3, raising: 'Series A' },
  'driftless-labs': {},
  'spark-protocol': { asks: 'storage providers to test with' },
  hypercerts: { maintains: 'the hypercerts standard' },
  cryptonet: { hiring: 1, maintains: 'proof systems for Filecoin' },
  'pl-research-collective': { asks: 'grant applications' },
  'meridian-ventures': { fundFocus: 'Seed · open infra and AI' },
  'northlight-capital': { fundFocus: 'Series A · storage and compute' },
  'pl-talent': { asks: 'roles to fill' },
  'pl-legal': { maintains: 'entity and token-law guides' },
  'pl-launchpad': { going: true },
};

export function teamReason(x: ImpactTeam, ctx: ViewCtx = DEFAULT_CTX): Reason {
  const sig = TEAM_SIGNALS[x.id] ?? {};
  const near = ctx.signedIn;
  if (near && x.name === VIEWER.team) return { kind: 'near', text: 'Your team' };
  if (near && sig.going) return { kind: 'near', text: `At ${VIEWER.event}, like you` };
  if (near && x.focusArea === VIEWER.focusArea && x.name !== VIEWER.team && !sig.fundFocus && !sig.hiring && !sig.raising)
    return { kind: 'near', text: `Works on ${VIEWER.focusArea}, like you` };
  if (sig.fundFocus) return { kind: 'offer', text: `Invests · ${sig.fundFocus}` };
  if (sig.hiring) return { kind: 'offer', text: `Hiring · ${sig.hiring} open ${sig.hiring === 1 ? 'role' : 'roles'}` };
  if (sig.raising) return { kind: 'offer', text: `Raising · ${sig.raising}` };
  if (sig.asks) return { kind: 'offer', text: `Looking for ${sig.asks}` };
  if (x.joinedDaysAgo <= NEW_WINDOW_DAYS) return { kind: 'momentum', text: joinedLabel(x.joinedDaysAgo) };
  if (x.postsThisMonth >= 3) return { kind: 'momentum', text: `${x.postsThisMonth} updates this month` };
  if (sig.maintains) return { kind: 'known', text: `Maintains ${sig.maintains}` };
  return { kind: 'known', text: `${plural(x.projects, 'project')} · ${plural(x.members, 'member')}` };
}

export function teamMark(x: ImpactTeam): Mark | null {
  if ((x.collections ?? []).includes('funds')) return { label: 'Investor', collection: 'funds' };
  // No Portfolio corner mark: LAB-3560 ships no tier tags, and a reviewer asked
  // why one team carries a tier label and another doesn't (2026-12-10).
  return null;
}
