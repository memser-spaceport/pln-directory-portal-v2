import { daysAgo, exp, type RoleCandidate } from '../team-profile/mocks';

import type { JobSearchStatus } from './viewerState';

/**
 * The candidate pool — every job aspirant on the board, for a recruiter who
 * wants to see who is available in general, not who answered one posting.
 *
 * Scope from the Prod/Eng standup, 2026-12-10 (Anuj's idea): **job aspirants,
 * not members** — people who signed up on the board to find work, which is
 * also why every one of them has applied at least once (the aspirant account
 * is opened by the apply flow). In the pool only if they chose to be seen by
 * PL network teams. Searchable by CV; newest first (2026-12-14), or by profile
 * completeness.
 *
 * The record is the candidates page's own `RoleCandidate`, so the same row and
 * the same member pane render it. `appliedAt` is their most recent application
 * anywhere on the board; `note` is unused here (no one application is "the"
 * application) and left empty.
 *
 * `cvText` stands in for the text the CV importer already extracts on upload
 * (`profile-shared` CV read). In production the search runs over that stored
 * text, never over the file.
 */
export interface PoolCandidate extends RoleCandidate {
  jobSearchStatus: JobSearchStatus;
  /** ISO. When they joined the pool: said yes to being seen by PL network teams.
   *  The list's default order (standup 2026-12-14: newest first, never "recently
   *  applied", since they did not apply to the viewer's job). */
  joinedAt: string;
  /** Their own line on what they want next, from the job-search step. */
  lookingFor: string;
  /** Years of work, from the experience entries (degrees left out). */
  years: number | null;
  /** Applications sent on the board, all time. */
  applicationCount: number;
  cvText?: string;
  /** How they are willing to work, in the board's own Workplace type values
   *  ('remote' | 'in-office' | 'hybrid'), from the job-search step. Anuj
   *  (2026-12-14): "someone may be in a location but may be open to relocation
   *  or remote work", so where someone lives is not the whole answer. */
  workplaces: WorkplacePref[];
  /** Willing to move for the right role. Lets a Location filter keep them. */
  openToRelocation: boolean;
}

export type WorkplacePref = 'remote' | 'in-office' | 'hybrid';

/** Mocked answers to the job-search step's two work questions, by person. */
const WORK_PREFS: Record<string, [WorkplacePref[], boolean]> = {
  'lena-hoffmann': [['remote', 'hybrid'], true],
  'arjun-mehta': [['remote'], true],
  'maria-gonzalez': [['hybrid', 'in-office'], false],
  'kwame-boateng': [['remote'], true],
  'yuki-tanaka': [['in-office', 'hybrid'], true],
  'tom-reilly': [['hybrid', 'in-office'], false],
  'sara-lindqvist': [['remote', 'hybrid'], false],
  'diego-alvarez': [['remote'], true],
  'amira-haddad': [['remote'], false],
  'jonas-weber': [['remote', 'in-office', 'hybrid'], false],
};

const DEGREE = /^(MSc|BSc|PhD|MBA|BA|MA)\b/;

/** Whole years since the first job (degrees skipped), or null with no history. */
const yearsOfWork = (history: Array<[string, string, string, string, string | null]>): number | null => {
  const starts = history.filter(([, title]) => !DEGREE.test(title)).map(([, , , start]) => Date.parse(`${start}-01`));
  if (!starts.length) return null;
  return Math.max(1, Math.floor((Date.now() - Math.min(...starts)) / (365.25 * 24 * 3600 * 1000)));
};

const avatar = (n: number) => `https://i.pravatar.cc/96?img=${n}`;

const aspirant = (p: {
  id: string;
  name: string;
  title: string;
  company: string;
  location: string;
  img: number;
  status: JobSearchStatus;
  applied: [days: number, hours?: number];
  applications: number;
  joined: number;
  lookingFor: string;
  skills: string[];
  bio?: string;
  linkedin?: boolean;
  github?: boolean;
  history: Array<[uid: string, title: string, company: string, start: string, end: string | null]>;
  cvText?: string;
}): PoolCandidate => {
  const memberId = p.id;
  return {
    id: `pool-${p.id}`,
    memberId,
    name: p.name,
    role: `${p.title} · ${p.company}`,
    title: p.title,
    team: p.company,
    location: p.location,
    email: `${p.id.replace('-', '.')}@example.com`,
    avatar: avatar(p.img),
    appliedAt: daysAgo(p.applied[0], p.applied[1] ?? 0),
    note: '',
    cv: p.cvText ? { name: `${memberId}-cv.pdf`, url: '#', size: 172032 } : undefined,
    skills: p.skills,
    experience: p.history.map(([uid, title, company, start, end]) =>
      exp(memberId, uid, title, company, start, end, p.location),
    ),
    profile: {
      bio: p.bio ? `<p>${p.bio}</p>` : undefined,
      openToWork: true,
      linkedinHandle: p.linkedin ? memberId.replace('-', '') : undefined,
      githubHandle: p.github ? memberId.replace('-', '') : undefined,
      /* Their employer, in the slot the profile header reads a team from — as
         the board's other aspirant mocks do (`boardCandidates.person`). Empty,
         the header prints production's "Team Not Provided". */
      teams: [{ id: p.company.toLowerCase().replace(/\s+/g, '-'), name: p.company, role: p.title, mainTeam: true }],
      contributions: [],
      repositories: [],
    },
    unseen: false,
    reviewed: false,
    jobAspirant: true,
    jobSearchStatus: p.status,
    joinedAt: daysAgo(p.joined, 3),
    lookingFor: p.lookingFor,
    years: yearsOfWork(p.history),
    applicationCount: p.applications,
    cvText: p.cvText,
    workplaces: WORK_PREFS[p.id]?.[0] ?? ['remote'],
    openToRelocation: WORK_PREFS[p.id]?.[1] ?? false,
  };
};

export const CANDIDATE_POOL: PoolCandidate[] = [
  aspirant({
    id: 'lena-hoffmann',
    name: 'Lena Hoffmann',
    title: 'Senior Backend Engineer',
    company: 'N26',
    location: 'Berlin, Germany',
    img: 23,
    status: 'actively-looking',
    applied: [0, 6],
    applications: 3,
    joined: 0,
    lookingFor: 'Backend or protocol engineering, storage or networking',
    skills: ['Go', 'Distributed Systems', 'PostgreSQL', 'Kubernetes', 'gRPC'],
    bio: 'Backend engineer on payments infrastructure for six years. Looking to move into open protocols, ideally storage or networking.',
    linkedin: true,
    github: true,
    history: [
      ['lh1', 'Senior Backend Engineer', 'N26', '2021-04', null],
      ['lh2', 'Backend Engineer', 'Zalando', '2018-09', '2021-03'],
      ['lh3', 'MSc, Distributed Systems', 'TU Munich', '2016-10', '2018-08'],
    ],
    cvText:
      'Led the migration of the ledger service to an event-sourced design in Go, handling 4M transactions a day. Built the internal gRPC service mesh and its Kubernetes operators. Side project: a libp2p-based peer sync for offline-first mobile wallets, 300 stars on GitHub. Master thesis on Byzantine fault tolerant consensus under partial synchrony.',
  }),
  aspirant({
    id: 'arjun-mehta',
    name: 'Arjun Mehta',
    title: 'Smart Contract Engineer',
    company: 'Independent',
    location: 'Bengaluru, India',
    img: 12,
    status: 'actively-looking',
    applied: [1, 2],
    applications: 5,
    joined: 1,
    lookingFor: 'Full-time smart contract or security role on a protocol team',
    skills: ['Solidity', 'Rust', 'EVM', 'Security Audits', 'Foundry'],
    bio: 'Independent auditor since 2022, 14 public audits. Want a full-time protocol team again.',
    github: true,
    history: [
      ['am1', 'Smart Contract Auditor', 'Independent', '2022-02', null],
      ['am2', 'Blockchain Engineer', 'Polygon', '2019-07', '2022-01'],
    ],
    cvText:
      'Fourteen public audits across lending, bridges and FVM actors, including two critical findings in cross-chain message verification. Wrote fuzzing harnesses in Foundry and property tests in Rust. Contributed the gas-accounting fix to the Filecoin EVM runtime (FEVM) in 2023.',
  }),
  aspirant({
    id: 'maria-gonzalez',
    name: 'María González',
    title: 'Product Designer',
    company: 'Typeform',
    location: 'Barcelona, Spain',
    img: 45,
    status: 'open-to-right-role',
    applied: [2, 4],
    applications: 1,
    joined: 2,
    lookingFor: 'Product design for developer tools',
    skills: ['Product Design', 'Design Systems', 'User Research', 'Figma'],
    bio: 'Designer on form builders and developer tools. I like the unglamorous parts: empty states, errors, settings.',
    linkedin: true,
    history: [
      ['mg1', 'Product Designer', 'Typeform', '2020-01', null],
      ['mg2', 'UX Designer', 'Glovo', '2017-05', '2019-12'],
    ],
    cvText:
      'Owned the design system at Typeform (180 components, token pipeline to code). Ran 40+ user interviews a quarter for the developer API product. Redesigned onboarding for wallet connection in a hackathon project with the IPFS community.',
  }),
  aspirant({
    id: 'kwame-boateng',
    name: 'Kwame Boateng',
    title: 'DevRel Engineer',
    company: 'Twilio',
    location: 'Accra, Ghana',
    img: 59,
    status: 'actively-looking',
    applied: [3],
    applications: 2,
    joined: 3,
    lookingFor: 'Developer relations or ecosystem growth',
    skills: ['Developer Relations', 'TypeScript', 'Technical Writing', 'Community'],
    bio: 'Developer advocate. I write the docs I wish I had and run workshops across West Africa.',
    linkedin: true,
    github: true,
    history: [
      ['kb1', 'DevRel Engineer', 'Twilio', '2021-08', null],
      ['kb2', 'Software Engineer', 'Hubtel', '2018-03', '2021-07'],
    ],
    cvText:
      'Wrote the quickstart series for the messaging APIs, the most visited docs section in 2023. Ran 25 in-person workshops for 1,200 developers. Built a TypeScript SDK sample app that pins user uploads to IPFS through web3.storage.',
  }),
  aspirant({
    id: 'yuki-tanaka',
    name: 'Yuki Tanaka',
    title: 'Research Engineer',
    company: 'University of Tokyo',
    location: 'Tokyo, Japan',
    img: 32,
    status: 'actively-looking',
    applied: [4, 3],
    applications: 2,
    joined: 5,
    lookingFor: 'Applied cryptography, proofs in production',
    skills: ['Cryptography', 'Zero-knowledge Proofs', 'Rust'],
    bio: 'Postdoc on succinct proofs. Moving from papers to shipped systems.',
    history: [
      ['yt1', 'Postdoctoral Researcher', 'University of Tokyo', '2023-04', null],
      ['yt2', 'PhD, Computer Science', 'University of Tokyo', '2019-04', '2023-03'],
    ],
    cvText:
      'Research on proof aggregation for storage proofs; co-author of a paper on SNARK-friendly commitments to sector data. Rust implementation of a Groth16 batch verifier, 3x faster than the reference. Talks at ZK Summit and Real World Crypto.',
  }),
  aspirant({
    id: 'tom-reilly',
    name: 'Tom Reilly',
    title: 'Operations Manager',
    company: 'Deliveroo',
    location: 'Dublin, Ireland',
    img: 13,
    status: 'open-to-right-role',
    applied: [6],
    applications: 1,
    joined: 6,
    lookingFor: 'Operations or grants program management',
    skills: ['Operations', 'Program Management'],
    linkedin: true,
    history: [
      ['tr1', 'Operations Manager', 'Deliveroo', '2019-02', null],
      ['tr2', 'Program Coordinator', 'Enterprise Ireland', '2016-01', '2019-01'],
    ],
    cvText:
      'Runs rider operations for 3 Irish cities, 2,000 riders. Set up a grants-style incentive program for restaurant partners, 400 applications reviewed a quarter. Before that, coordinated a national startup grants program.',
  }),
  aspirant({
    id: 'sara-lindqvist',
    name: 'Sara Lindqvist',
    title: 'Data Engineer',
    company: 'Spotify',
    location: 'Stockholm, Sweden',
    img: 44,
    status: 'open-to-right-role',
    applied: [8],
    applications: 2,
    joined: 9,
    lookingFor: 'Data engineering on network or on-chain data',
    skills: ['Python', 'Data Pipelines', 'Analytics', 'dbt', 'BigQuery'],
    bio: 'Data engineer who likes metrics people can trust. Interested in network analytics and on-chain data.',
    linkedin: true,
    github: true,
    history: [
      ['sl1', 'Data Engineer', 'Spotify', '2020-09', null],
      ['sl2', 'Analyst', 'Klarna', '2018-06', '2020-08'],
    ],
    cvText:
      'Built the listening-events pipeline feeding 30 dashboards (dbt, BigQuery, Airflow). Personal project: a Filecoin deal-market dashboard indexing storage provider retrieval success rates, used by two SP communities.',
  }),
  aspirant({
    id: 'diego-alvarez',
    name: 'Diego Álvarez',
    title: 'Frontend Engineer',
    company: 'Mercado Libre',
    location: 'Buenos Aires, Argentina',
    img: 60,
    status: 'actively-looking',
    applied: [10],
    applications: 4,
    joined: 12,
    lookingFor: 'Frontend for wallets or developer products',
    skills: ['React', 'TypeScript', 'Next.js'],
    history: [
      ['da1', 'Frontend Engineer', 'Mercado Libre', '2021-01', null],
      ['da2', 'Web Developer', 'Globant', '2018-04', '2020-12'],
    ],
    cvText:
      'Rebuilt checkout in Next.js with a 22% faster time to interactive. Maintainer of a React hooks library for wallet connections (WalletConnect, MetaMask).',
  }),
  aspirant({
    id: 'amira-haddad',
    name: 'Amira Haddad',
    title: 'Community Manager',
    company: 'Freelance',
    location: 'Remote',
    img: 26,
    status: 'actively-looking',
    applied: [14],
    applications: 1,
    joined: 15,
    lookingFor: 'Community and events for an open-source ecosystem',
    skills: ['Community', 'Events'],
    bio: 'Freelance community manager for two open-source projects since 2023. I run meetups and contributor onboarding, and moderate Discord and the forum.',
    history: [],
  }),
  aspirant({
    id: 'jonas-weber',
    name: 'Jonas Weber',
    title: 'Site Reliability Engineer',
    company: 'Hetzner',
    location: 'Nuremberg, Germany',
    img: 68,
    status: 'open-to-right-role',
    applied: [21],
    applications: 1,
    joined: 22,
    lookingFor: 'Infrastructure or SRE, storage provider operations',
    skills: ['Linux', 'Kubernetes', 'Terraform', 'Observability', 'Networking'],
    bio: 'SRE for bare-metal fleets. Comfortable at 3am with a pager and a packet capture.',
    linkedin: true,
    history: [
      ['jw1', 'Site Reliability Engineer', 'Hetzner', '2019-10', null],
      ['jw2', 'Systems Administrator', 'IONOS', '2016-08', '2019-09'],
    ],
    cvText:
      'Runs observability (Prometheus, Grafana, Loki) for 40,000 bare-metal servers. Automated provisioning with Terraform and Ansible. Operated a storage provider node on the Filecoin network for 18 months as a side project.',
  }),
];

/**
 * How much of the profile a hiring team has to go on: seven things the
 * candidates pane shows. Used for the sort only — no number is drawn on a
 * person (design-thinking lesson 26).
 */
export const profileCompleteness = (c: PoolCandidate): number =>
  [
    Boolean(c.profile.bio),
    c.skills.length >= 3,
    c.experience.length > 0,
    Boolean(c.cv),
    Boolean(c.profile.linkedinHandle || c.profile.githubHandle),
    c.location !== 'Remote',
    Boolean(c.title),
  ].filter(Boolean).length / 7;

/** Newest = most recently joined the pool. Never "recently applied": these
 *  people did not apply to the viewer's job (standup 2026-12-14). */
export type PoolSort = 'newest' | 'complete';

export const POOL_SORT_OPTIONS: { value: PoolSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'complete', label: 'Most complete profile' },
];

export const sortPool = (people: PoolCandidate[], sort: PoolSort): PoolCandidate[] =>
  [...people].sort((a, b) =>
    sort === 'complete'
      ? profileCompleteness(b) - profileCompleteness(a) || b.joinedAt.localeCompare(a.joinedAt)
      : b.joinedAt.localeCompare(a.joinedAt),
  );

/**
 * "Match to role": the words a role is about, so the list can be narrowed to
 * people whose profile or CV mentions them. A filter, not a ranking: no score
 * and no "suggested" (standup 2026-12-14). Keyed by role title; a role with no
 * entry falls back to the words of its title.
 */
const ROLE_KEYWORDS: Record<string, string[]> = {
  'Head of Ecosystem Growth': ['ecosystem', 'growth', 'developer relations', 'community', 'partnerships'],
  'Grants Program Operations Lead': ['grants', 'operations', 'program'],
  'Community Manager, Filecoin Ecosystem': ['community', 'events', 'ecosystem'],
  'Senior Smart Contract Engineer (FVM)': ['solidity', 'smart contract', 'fvm', 'evm'],
  'Technical Writer, Specifications': ['technical writing', 'docs', 'documentation'],
};

const GENERIC = new Set(['senior', 'lead', 'head', 'manager', 'engineer', 'of', 'and', 'the', 'for', 'staff', 'principal']);

export function roleKeywords(title: string): string[] {
  return (
    ROLE_KEYWORDS[title] ??
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !GENERIC.has(w))
  );
}

/** Whether any of the role's words is in their title, skills, bio, looking-for line or CV. */
export function matchesRoleKeywords(c: PoolCandidate, keywords: string[]): boolean {
  const haystack = [c.title, c.skills.join(' '), c.profile.bio ?? '', c.lookingFor, c.cvText ?? '']
    .join(' ')
    .toLowerCase();
  return keywords.some((k) => haystack.includes(k));
}

/** Where a search term was found, when it wasn't in the name or the role line
 *  (those are on the row already, so they need no explanation). */
export type PoolMatch = { where: 'skill'; text: string } | { where: 'cv'; before: string; hit: string; after: string };

export function matchPool(c: PoolCandidate, term: string): PoolMatch | null | false {
  const t = term.toLowerCase();
  if (c.name.toLowerCase().includes(t) || c.role.toLowerCase().includes(t)) return null;
  const skill = c.skills.find((sk) => sk.toLowerCase().includes(t));
  if (skill) return { where: 'skill', text: skill };
  const at = c.cvText?.toLowerCase().indexOf(t) ?? -1;
  if (c.cvText && at >= 0) {
    /* Lead with the hit: the row's third line fits ~35 characters beside the
       date, so only a word or two goes before the term, starting on a word
       boundary, and the ellipsis can only ever cut the context after it. */
    const wordStart = c.cvText.lastIndexOf(' ', Math.max(0, at - 12));
    const start = at <= 12 ? 0 : wordStart + 1;
    const end = Math.min(c.cvText.length, at + t.length + 40);
    return {
      where: 'cv',
      before: `${start > 0 ? '…' : ''}${c.cvText.slice(start, at)}`,
      hit: c.cvText.slice(at, at + t.length),
      after: `${c.cvText.slice(at + t.length, end)}${end < c.cvText.length ? '…' : ''}`,
    };
  }
  return false;
}
