// LAB-3484 researcher directory v2. Every person, lab, work and ID here is
// fictional. No member data. Dates count from MOCK_TODAY so SSR and the first
// client render agree.

export const MOCK_TODAY = '2026-12-02';

export type FocusKey = 'crypto' | 'networks' | 'incentives' | 'governance';

export type FocusArea = {
  key: FocusKey;
  label: string;
  topics: string[];
};

export const FOCUS_AREAS: FocusArea[] = [
  {
    key: 'crypto',
    label: 'Cryptography',
    topics: ['Zero-knowledge proofs', 'Vector commitments', 'Threshold cryptography', 'Folding schemes'],
  },
  {
    key: 'networks',
    label: 'Networks and storage',
    topics: ['Peer-to-peer networks', 'DHT', 'Network measurement', 'Storage proofs'],
  },
  {
    key: 'incentives',
    label: 'Incentives and mechanism design',
    topics: ['Mechanism design', 'Cryptoeconomics', 'Agent-based simulation'],
  },
  {
    key: 'governance',
    label: 'Governance and public goods',
    topics: ['Public goods funding', 'Governance', 'Policy analysis'],
  },
];

export type WorkKind = 'Paper' | 'Preprint' | 'Code' | 'Dataset' | 'Technical note';

export type PublicWork = {
  title: string;
  kind: WorkKind;
  year: number;
  venue?: string;
  /** Co-authors who are in this directory, by researcher id. */
  coauthorIds: string[];
  /** Co-authors who are not in this directory. */
  otherCoauthors?: string[];
};

/** How two researchers work together. The relation is always named, never implied. */
export type RelationKind = 'Same project' | 'Advises' | 'Advised by' | 'Joint grant';

export type Collaborator = {
  id: string;
  relation: RelationKind;
  /** What they work on together. */
  context: string;
};

export type Researcher = {
  id: string;
  name: string;
  role: string;
  affiliation?: string;
  location?: string;
  focus: FocusKey;
  topics: string[];
  current: {
    title: string;
    summary: string;
    since: string; // YYYY-MM
  };
  works: PublicWork[];
  collaborators: Collaborator[];
  orcid?: string;
  updatedAt: string; // YYYY-MM-DD
  /** Set for the profile the visitor makes in the walkthrough. */
  isYou?: boolean;
  /** Profile photo. Without one the avatar draws initials (a new profile has none). */
  photo?: string;
  /** Booking link (fictional). With one, the profile offers Schedule Meeting instead of Request an intro. */
  officeHours?: string;
  /** Network teams, in the member profile's shape (production TeamsList). */
  teams?: ResearcherTeam[];
  /** Network projects, in the member profile's shape (production ContributionsList). */
  projectContributions?: ResearcherProject[];
};

export type ResearcherTeam = { id: string; name: string; role: string; logo: null; mainTeam: boolean };
export type ResearcherProject = {
  uid: string;
  projectUid: string;
  role: string;
  currentProject: boolean;
  startDate: string;
  endDate: string | null;
  project: { name: string; isDeleted: false; logo: null };
};

/** Stock placeholder faces (i.pravatar.cc, as f1-who-viewed uses), chosen as calm portraits. Fictional people. */
const PHOTO_IDS: Record<string, number> = {
  'amara-osei': 35,
  'jonas-whitfield': 12,
  'tomas-ferreira': 13,
  'lena-brandt': 32,
  'daniel-okafor': 59,
  'hana-sato': 26,
  'mei-lin-zhao': 42,
  'ravi-menon': 68,
  'priya-raman': 16,
  'sofia-marquez': 36,
};

const BASE_RESEARCHERS: Researcher[] = [
  {
    id: 'amara-osei',
    name: 'Amara Osei',
    role: 'Research Scientist',
    affiliation: 'Lattice Works',
    location: 'Lisbon, Portugal',
    focus: 'crypto',
    topics: ['Vector commitments', 'Zero-knowledge proofs'],
    current: {
      title: 'Cheaper commitment updates for stateless clients',
      summary:
        'Amara looks for a way to update a vector commitment when many keys change at once. The goal is proofs that a low-end phone can check.',
      since: '2026-04',
    },
    works: [
      {
        title: 'Batch Updates for Subvector Commitments',
        kind: 'Preprint',
        year: 2026,
        venue: 'Example ePrint 2026/311',
        coauthorIds: ['hana-sato'],
        otherCoauthors: ['R. Lindqvist'],
      },
      {
        title: 'vc-bench: reproducible commitment benchmarks',
        kind: 'Code',
        year: 2026,
        coauthorIds: ['daniel-okafor'],
      },
      { title: 'Notes on proof size and verifier time', kind: 'Technical note', year: 2025, coauthorIds: [] },
    ],
    collaborators: [
      { id: 'hana-sato', relation: 'Same project', context: 'Commitment schemes for light clients' },
      { id: 'daniel-okafor', relation: 'Advises', context: 'Soundness of folding-scheme memory trade-offs' },
    ],
    orcid: '0000-0000-0000-0001',
    updatedAt: '2026-11-25',
  },
  {
    id: 'jonas-whitfield',
    name: 'Jonas Whitfield',
    role: 'Network Researcher',
    affiliation: 'Halden Measurement Group',
    location: 'Berlin, Germany',
    focus: 'networks',
    topics: ['Network measurement', 'DHT', 'Peer-to-peer networks'],
    current: {
      title: 'Who causes churn in a public DHT',
      summary:
        'Jonas measures node churn and lookup latency every week. He now tries to link churn to the operators that cause it.',
      since: '2025-11',
    },
    works: [
      {
        title: 'Weekly DHT churn and lookup latency, 2024–2026',
        kind: 'Dataset',
        year: 2026,
        coauthorIds: ['tomas-ferreira'],
      },
      {
        title: 'Measuring Lookup Paths in Large Kademlia Networks',
        kind: 'Paper',
        year: 2025,
        venue: 'Example Workshop on Network Measurement',
        coauthorIds: ['tomas-ferreira', 'lena-brandt'],
      },
    ],
    collaborators: [
      { id: 'tomas-ferreira', relation: 'Same project', context: 'DHT crawler and churn dataset' },
      { id: 'lena-brandt', relation: 'Advised by', context: 'Statistics for the churn study' },
    ],
    updatedAt: '2026-11-26',
  },
  {
    id: 'tomas-ferreira',
    name: 'Tomás Ferreira',
    role: 'Research Engineer',
    affiliation: 'Halden Measurement Group',
    location: 'Porto, Portugal',
    focus: 'networks',
    topics: ['Peer-to-peer networks', 'Network measurement'],
    current: {
      title: 'A low-cost crawler for content routing',
      summary: 'Tomás builds a crawler that maps content routing with one small server. He shares the data each month.',
      since: '2026-07',
    },
    works: [
      {
        title: 'Weekly DHT churn and lookup latency, 2024–2026',
        kind: 'Dataset',
        year: 2026,
        coauthorIds: ['jonas-whitfield'],
      },
      {
        title: 'Measuring Lookup Paths in Large Kademlia Networks',
        kind: 'Paper',
        year: 2025,
        venue: 'Example Workshop on Network Measurement',
        coauthorIds: ['jonas-whitfield', 'lena-brandt'],
      },
    ],
    collaborators: [{ id: 'jonas-whitfield', relation: 'Same project', context: 'DHT crawler and churn dataset' }],
    updatedAt: '2026-11-29',
  },
  {
    id: 'lena-brandt',
    name: 'Lena Brandt',
    role: 'Senior Researcher',
    affiliation: 'Northgate Institute',
    location: 'Zurich, Switzerland',
    focus: 'networks',
    topics: ['Storage proofs', 'Network measurement'],
    current: {
      title: 'Faster proofs of replication on commodity disks',
      summary: 'Lena tests how disk speed changes the cost of proofs of replication. She compares three proof designs.',
      since: '2026-02',
    },
    works: [
      {
        title: 'Measuring Lookup Paths in Large Kademlia Networks',
        kind: 'Paper',
        year: 2025,
        venue: 'Example Workshop on Network Measurement',
        coauthorIds: ['jonas-whitfield', 'tomas-ferreira'],
      },
      {
        title: 'Replication Proofs Under Real Disk Limits',
        kind: 'Paper',
        year: 2024,
        venue: 'Example Storage Symposium',
        coauthorIds: [],
        otherCoauthors: ['K. Moreau', 'J. Adeyemi'],
      },
    ],
    collaborators: [
      { id: 'jonas-whitfield', relation: 'Advises', context: 'Statistics for the churn study' },
      { id: 'mei-lin-zhao', relation: 'Joint grant', context: 'Example Open Storage Research Grant, 2026' },
    ],
    orcid: '0000-0000-0000-0002',
    updatedAt: '2026-10-14',
  },
  {
    id: 'daniel-okafor',
    name: 'Daniel Okafor',
    role: 'Research Engineer',
    affiliation: 'Cobalt Proof Lab',
    location: 'Lagos, Nigeria',
    focus: 'crypto',
    topics: ['Folding schemes', 'Zero-knowledge proofs'],
    current: {
      title: 'A folding-scheme prover that runs in the browser',
      summary: 'Daniel ports a Rust prover to WebAssembly. He measures memory use on mid-range laptops and phones.',
      since: '2026-05',
    },
    works: [
      { title: 'nova-wasm: a browser prover experiment', kind: 'Code', year: 2026, coauthorIds: [] },
      { title: 'vc-bench: reproducible commitment benchmarks', kind: 'Code', year: 2026, coauthorIds: ['amara-osei'] },
    ],
    collaborators: [
      { id: 'amara-osei', relation: 'Advised by', context: 'Soundness of folding-scheme memory trade-offs' },
    ],
    updatedAt: '2026-11-10',
  },
  {
    id: 'hana-sato',
    name: 'Hana Sato',
    role: 'Research Scientist',
    affiliation: 'Lattice Works',
    location: 'Tokyo, Japan',
    focus: 'crypto',
    topics: ['Threshold cryptography', 'Vector commitments'],
    current: {
      title: 'Threshold signatures without a trusted dealer',
      summary:
        'Hana designs a key setup for threshold BLS that needs no trusted party. She targets bridges with many signers.',
      since: '2026-01',
    },
    works: [
      {
        title: 'Batch Updates for Subvector Commitments',
        kind: 'Preprint',
        year: 2026,
        venue: 'Example ePrint 2026/311',
        coauthorIds: ['amara-osei'],
        otherCoauthors: ['R. Lindqvist'],
      },
      {
        title: 'Dealer-free Threshold BLS, Revisited',
        kind: 'Paper',
        year: 2025,
        venue: 'Example Conference on Applied Cryptography',
        coauthorIds: [],
        otherCoauthors: ['S. Varga'],
      },
    ],
    collaborators: [{ id: 'amara-osei', relation: 'Same project', context: 'Commitment schemes for light clients' }],
    updatedAt: '2026-09-18',
  },
  {
    id: 'mei-lin-zhao',
    name: 'Mei-Lin Zhao',
    role: 'PhD Researcher',
    affiliation: 'Riverbend University',
    location: 'Singapore',
    focus: 'incentives',
    topics: ['Mechanism design', 'Agent-based simulation'],
    current: {
      title: 'Collateral rules for proof-of-storage markets',
      summary:
        'Mei-Lin simulates how collateral and sample rates change provider behavior. She models honest and lazy providers.',
      since: '2025-09',
    },
    works: [
      {
        title: 'Sample Rates and Collateral in Proof-of-Storage Markets',
        kind: 'Preprint',
        year: 2026,
        venue: 'Example arXiv 2610.01234',
        coauthorIds: ['ravi-menon'],
      },
    ],
    collaborators: [
      { id: 'ravi-menon', relation: 'Advised by', context: 'Market design for storage collateral' },
      { id: 'lena-brandt', relation: 'Joint grant', context: 'Example Open Storage Research Grant, 2026' },
    ],
    updatedAt: '2026-10-30',
  },
  {
    id: 'ravi-menon',
    name: 'Ravi Menon',
    role: 'Associate Professor',
    affiliation: 'Riverbend University',
    location: 'Bengaluru, India',
    focus: 'incentives',
    topics: ['Cryptoeconomics', 'Mechanism design'],
    current: {
      title: 'Fee markets that stay fair under congestion',
      summary: 'Ravi studies fee rules that keep small users in the market when blocks are full.',
      since: '2026-03',
    },
    works: [
      {
        title: 'Sample Rates and Collateral in Proof-of-Storage Markets',
        kind: 'Preprint',
        year: 2026,
        venue: 'Example arXiv 2610.01234',
        coauthorIds: ['mei-lin-zhao'],
      },
      {
        title: 'Congestion Pricing for Open Networks',
        kind: 'Paper',
        year: 2024,
        venue: 'Example Journal of Mechanism Design',
        coauthorIds: [],
        otherCoauthors: ['A. Kowalski'],
      },
    ],
    collaborators: [{ id: 'mei-lin-zhao', relation: 'Advises', context: 'Market design for storage collateral' }],
    orcid: '0000-0000-0000-0003',
    updatedAt: '2026-11-04',
  },
  {
    id: 'priya-raman',
    name: 'Priya Raman',
    role: 'Senior Researcher',
    affiliation: 'Open Commons Lab',
    location: 'Toronto, Canada',
    focus: 'governance',
    topics: ['Public goods funding', 'Governance'],
    current: {
      title: 'Fair ways to judge research impact',
      summary:
        'Priya interviews funded researchers about impact reviews. She drafts a review method that they also accept.',
      since: '2026-06',
    },
    works: [
      {
        title: 'Retroactive Funding in Practice: Five Rounds Reviewed',
        kind: 'Paper',
        year: 2026,
        venue: 'Example Journal of Open Research',
        coauthorIds: ['sofia-marquez'],
      },
      { title: 'Plural Funding Methods for Open Research', kind: 'Technical note', year: 2025, coauthorIds: [] },
    ],
    collaborators: [{ id: 'sofia-marquez', relation: 'Same project', context: 'Impact review study' }],
    updatedAt: '2026-08-21',
  },
  {
    id: 'sofia-marquez',
    name: 'Sofía Márquez',
    role: 'Policy Researcher',
    location: 'Mexico City, Mexico',
    focus: 'governance',
    topics: ['Policy analysis', 'Public goods funding'],
    current: {
      title: 'Grant rules that small labs can follow',
      summary: 'Sofía compares grant terms across open research funds. She lists the terms that block small labs.',
      since: '2026-08',
    },
    works: [
      {
        title: 'Retroactive Funding in Practice: Five Rounds Reviewed',
        kind: 'Paper',
        year: 2026,
        venue: 'Example Journal of Open Research',
        coauthorIds: ['priya-raman'],
      },
    ],
    collaborators: [{ id: 'priya-raman', relation: 'Same project', context: 'Impact review study' }],
    updatedAt: '2026-11-18',
  },
];

// ── 90 more, generated, so the directory has the 100 people a real one would.
// Deterministic (index arithmetic only, no Math.random or Date.now): SSR and the
// first client render must agree. Older than the hand-written ten, so those lead.

const FIRST = [
  'Aiko',
  'Bruno',
  'Chiara',
  'Dmitri',
  'Elena',
  'Farah',
  'Gabriel',
  'Ines',
  'Jun',
  'Kofi',
  'Laila',
  'Marco',
  'Nadia',
  'Oren',
  'Paula',
  'Quentin',
  'Rosa',
  'Samir',
  'Tara',
  'Ugo',
  'Vera',
  'Wen',
  'Ximena',
  'Yusuf',
  'Zara',
  'Anika',
  'Bilal',
  'Clara',
  'Diego',
  'Esther',
];
const LAST = [
  'Abara',
  'Bergström',
  'Castell',
  'Dufort',
  'Eklund',
  'Ferraz',
  'Goran',
  'Halloran',
  'Ivers',
  'Jaramillo',
  'Kestrel',
  'Lindell',
  'Moreau',
  'Nakagawa',
  'Okonkwo',
  'Pellegrini',
  'Quist',
  'Rourke',
  'Sandoval',
  'Thorne',
  'Umeki',
  'Valdés',
  'Whitcombe',
  'Xu',
  'Yilmaz',
  'Zeller',
  'Arden',
  'Brisco',
  'Calloway',
  'Demir',
];
const ROLES = [
  'Research Scientist',
  'PhD Researcher',
  'Research Engineer',
  'Postdoctoral Researcher',
  'Senior Researcher',
  'Associate Professor',
];
const LABS = [
  'Lattice Works',
  'Halden Measurement Group',
  'Cobalt Proof Lab',
  'Riverbend University',
  'Northgate Institute',
  'Open Commons Lab',
  'Meridian Systems Lab',
  'Ashgrove College',
  undefined,
];
const PLACES = [
  'Lisbon, Portugal',
  'Berlin, Germany',
  'Toronto, Canada',
  'Nairobi, Kenya',
  'Singapore',
  'Austin, USA',
  'Zurich, Switzerland',
  'Seoul, South Korea',
  'Buenos Aires, Argentina',
  'Paris, France',
  undefined,
];
const FOCI: FocusKey[] = ['crypto', 'networks', 'incentives', 'governance', 'crypto', 'networks', 'incentives'];
const KINDS: WorkKind[] = ['Paper', 'Preprint', 'Code', 'Dataset', 'Technical note'];

const QUESTIONS: Record<FocusKey, string[]> = {
  crypto: [
    'Smaller proofs for recursive verification',
    'Commitments that survive key rotation',
    'Threshold signing without a coordinator',
    'Faster provers on consumer GPUs',
  ],
  networks: [
    'Where lookups stall in large DHTs',
    'Cheap proofs that data is still stored',
    'Measuring churn across public networks',
    'Routing content without a central index',
  ],
  incentives: [
    'Fee rules that resist collusion',
    'Simulating storage markets under stress',
    'Auctions that small providers can join',
    'Rewards that keep nodes honest over time',
  ],
  governance: [
    'How small grants change what gets built',
    'Voting rules for open-source funds',
    'Measuring the reach of public goods',
    'Policy for shared research infrastructure',
  ],
};

function daysBefore(base: string, days: number) {
  const d = new Date(`${base}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

const GENERATED: Researcher[] = Array.from({ length: 90 }, (_, i) => {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 7 + 3) % LAST.length];
  const name = `${first} ${last}`;
  const id = `${first}-${last}-${i}`.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const focus = FOCI[i % FOCI.length];
  const area = FOCUS_AREAS.find((f) => f.key === focus)!;
  const t1 = area.topics[i % area.topics.length];
  const t2 = area.topics[(i + 1) % area.topics.length];
  const question = QUESTIONS[focus][i % 4];
  const updatedAt = daysBefore('2026-08-01', i * 4);
  const workCount = i % 4;
  return {
    id,
    name,
    role: ROLES[i % ROLES.length],
    affiliation: LABS[(i * 5) % LABS.length],
    location: PLACES[(i * 3) % PLACES.length],
    focus,
    topics: t1 === t2 ? [t1] : [t1, t2],
    current: {
      title: question,
      summary: `${first} works on ${t1.toLowerCase()}, with results shared as they come in.`,
      since: updatedAt.slice(0, 7),
    },
    works: Array.from({ length: workCount }, (_, w) => ({
      title: `${t1}: ${['a first look', 'open questions', 'a benchmark', 'field notes'][w]}`,
      kind: KINDS[(i + w) % KINDS.length],
      year: 2026 - w,
      coauthorIds: [],
    })),
    collaborators: [],
    updatedAt,
    // About half have a photo; the rest draw initials, as a real directory would.
    photo: i % 2 === 0 ? `https://i.pravatar.cc/160?u=${id}` : undefined,
  };
});

/** Who keeps office hours (fictional booking links). Amara and Ravi among the first ten; every third of the rest. */
const OFFICE_HOURS_IDS = new Set(['amara-osei', 'ravi-menon', 'lena-brandt']);
const booking = (id: string) => `https://cal.com/${id}/30min`;

/* ---- Teams and projects (fictional), as every network profile shows them ---- */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The affiliation is their primary team; independents have none. */
const affiliationTeam = (r: Researcher): ResearcherTeam[] =>
  r.affiliation ? [{ id: slug(r.affiliation), name: r.affiliation, role: r.role, logo: null, mainTeam: true }] : [];

const EXTRA_TEAMS: Record<string, ResearcherTeam[]> = {
  'amara-osei': [{ id: 'pl-research', name: 'PL Research Collective', role: 'Advisor', logo: null, mainTeam: false }],
  'lena-brandt': [{ id: 'pl-research', name: 'PL Research Collective', role: 'Fellow', logo: null, mainTeam: false }],
  'ravi-menon': [
    { id: 'cryptoecon-lab', name: 'CryptoEcon Lab', role: 'Research Advisor', logo: null, mainTeam: false },
  ],
};

const project = (
  id: string,
  name: string,
  role: string,
  startDate: string,
  endDate: string | null = null,
): ResearcherProject => ({
  uid: `${id}-${slug(name)}`,
  projectUid: slug(name),
  role,
  currentProject: endDate === null,
  startDate: `${startDate}-01T00:00:00.000Z`,
  endDate: endDate ? `${endDate}-01T00:00:00.000Z` : null,
  project: { name, isDeleted: false, logo: null },
});

const BASE_PROJECTS: Record<string, ResearcherProject[]> = {
  'amara-osei': [
    project('amara-osei', 'Light Client Commitments', 'Research Lead', '2025-03'),
    project('amara-osei', 'Folding Proofs Toolkit', 'Contributor', '2023-06', '2025-01'),
  ],
  'jonas-whitfield': [project('jonas-whitfield', 'DHT Churn Observatory', 'Lead Researcher', '2024-09')],
  'tomas-ferreira': [project('tomas-ferreira', 'DHT Churn Observatory', 'Research Engineer', '2024-09')],
  'lena-brandt': [
    project('lena-brandt', 'Open Storage Research Grant', 'Co-investigator', '2026-01'),
    project('lena-brandt', 'DHT Churn Observatory', 'Advisor', '2024-11'),
  ],
  'daniel-okafor': [project('daniel-okafor', 'Folding Proofs Toolkit', 'Maintainer', '2024-02')],
  'hana-sato': [project('hana-sato', 'Light Client Commitments', 'Research Scientist', '2025-03')],
  'mei-lin-zhao': [
    project('mei-lin-zhao', 'Storage Collateral Markets', 'PhD Researcher', '2025-09'),
    project('mei-lin-zhao', 'Open Storage Research Grant', 'Co-investigator', '2026-01'),
  ],
  'ravi-menon': [project('ravi-menon', 'Storage Collateral Markets', 'Principal Investigator', '2025-09')],
  'priya-raman': [project('priya-raman', 'Impact Review Commons', 'Research Lead', '2025-05')],
  'sofia-marquez': [project('sofia-marquez', 'Impact Review Commons', 'Policy Researcher', '2025-05')],
};

const FOCUS_PROJECTS: Record<FocusKey, string[]> = {
  crypto: ['Folding Proofs Toolkit', 'Light Client Commitments'],
  networks: ['DHT Churn Observatory', 'Gossip Bandwidth Study'],
  incentives: ['Storage Collateral Markets', 'Retrieval Pricing Lab'],
  governance: ['Impact Review Commons', 'Public Goods Funding Atlas'],
};

/** Generated people: one project in their focus area; every fourth has none (production shows "Not provided"). */
const generatedProjects = (r: Researcher, i: number): ResearcherProject[] =>
  i % 4 === 3 ? [] : [project(r.id, FOCUS_PROJECTS[r.focus][i % 2], r.role, r.current.since)];

export const RESEARCHERS: Researcher[] = [
  ...BASE_RESEARCHERS.map((r) => ({
    ...r,
    photo: PHOTO_IDS[r.id] ? `https://i.pravatar.cc/160?img=${PHOTO_IDS[r.id]}` : undefined,
    officeHours: OFFICE_HOURS_IDS.has(r.id) ? booking(r.id) : undefined,
    teams: [...affiliationTeam(r), ...(EXTRA_TEAMS[r.id] ?? [])],
    projectContributions: BASE_PROJECTS[r.id] ?? [],
  })),
  ...GENERATED.map((r, i) => ({
    ...r,
    officeHours: i % 3 === 0 ? booking(r.id) : undefined,
    teams: affiliationTeam(r),
    projectContributions: generatedProjects(r, i),
  })),
];

/** The visitor's LabOS identity when the preview is set to "Has a LabOS profile". Fictional. */
export const MOCK_LABOS_IDENTITY = {
  name: 'Alex Rivera',
  email: 'alex.rivera@example.com',
  affiliation: 'Example Research Collective',
};

/**
 * What an existing member's researcher-type LabOS profile already says (standup
 * 2026-12-04: port it and ask them to approve it). Fictional.
 */
export const MOCK_PORTED: { line: string; focus: FocusKey; topics: string[] } = {
  line: 'Cheaper storage proofs for light clients',
  focus: 'networks',
  topics: ['Storage proofs', 'Peer-to-peer networks'],
};

/**
 * Works OpenAlex returns for the name (the V1 source; ORCID is optional). A name
 * match can catch someone else's work, so the member ticks their own. Fictional.
 */
export const MOCK_OPENALEX_WORKS: (PublicWork & { id: string })[] = [
  {
    id: 'oa-1',
    title: 'Sampling Storage Proofs at Network Scale',
    kind: 'Paper',
    year: 2026,
    venue: 'Example Systems Workshop',
    coauthorIds: [],
  },
  { id: 'oa-2', title: 'Light Clients Without Full Retrieval', kind: 'Preprint', year: 2025, coauthorIds: [] },
  { id: 'oa-3', title: 'A Census of Public DHT Peers', kind: 'Dataset', year: 2024, coauthorIds: [] },
];

/** Only approved LabOS members can add research (V1). A new visitor signs in first. */
export type VisitorMode = 'new' | 'member' | 'ported';

export const VISITOR_OPTIONS: { value: VisitorMode; label: string }[] = [
  { value: 'new', label: 'New visitor' },
  { value: 'member', label: 'Has a LabOS profile' },
  { value: 'ported', label: 'Has research on LabOS' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatUpdated(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [ty, tm, td] = MOCK_TODAY.split('-').map(Number);
  const days = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / 864e5);
  if (days <= 0) return 'Updated today';
  if (days === 1) return 'Updated yesterday';
  if (days < 7) return `Updated ${days} days ago`;
  if (days < 14) return 'Updated last week';
  if (days < 45) return `Updated ${Math.round(days / 7)} weeks ago`;
  return `Updated ${MONTHS[m - 1]} ${y}`;
}

export function formatMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function focusLabel(key: FocusKey): string {
  return FOCUS_AREAS.find((f) => f.key === key)?.label ?? key;
}

/**
 * "Being discussed": topics with the most forum threads and network news in the
 * last 30 days. Fictional. Each topic is one the directory knows, so it filters
 * All researchers to the people who work on it.
 */
export type DiscussedTopic = {
  topic: string;
  focus: FocusKey;
  /** Forum threads and news posts in the last 30 days. */
  discussions: number;
  /** The newest thread, as its title reads. */
  latest: { title: string; date: string };
};

export const DISCUSSED_TOPICS: DiscussedTopic[] = [
  {
    topic: 'Folding schemes',
    focus: 'crypto',
    discussions: 14,
    latest: { title: 'Is a folding prover fast enough for client-side proofs yet?', date: '2026-12-01' },
  },
  {
    topic: 'Storage proofs',
    focus: 'networks',
    discussions: 11,
    latest: { title: 'Proof of replication costs after the new sealing pipeline', date: '2026-11-30' },
  },
  {
    topic: 'Public goods funding',
    focus: 'governance',
    discussions: 9,
    latest: { title: 'What we learned from three rounds of retro funding', date: '2026-11-28' },
  },
  {
    topic: 'Agent-based simulation',
    focus: 'incentives',
    discussions: 7,
    latest: { title: 'Simulating fee markets with LLM agents: useful or noise?', date: '2026-11-27' },
  },
  {
    topic: 'DHT',
    focus: 'networks',
    discussions: 5,
    latest: { title: 'Lookup latency numbers from the November crawl', date: '2026-11-24' },
  },
];

/** Research events from the Events page, the next few. Fictional. */
export type ResearchEvent = {
  id: string;
  name: string;
  /** The name on a hero chip. */
  short: string;
  /** YYYY-MM-DD; end only when it runs longer than a day. */
  start: string;
  end?: string;
  place: string;
  focus: FocusKey;
  host: string;
  /** How many directory researchers said they're going. */
  going: number;
};

export const RESEARCH_EVENTS: ResearchEvent[] = [
  {
    id: 'neurips-retreat',
    name: 'Research retreat at NeurIPS',
    short: 'NeurIPS retreat',
    start: '2026-12-07',
    end: '2026-12-08',
    place: 'San Diego, CA',
    focus: 'incentives',
    host: 'Protocol Labs Research',
    going: 9,
  },
  {
    id: 'zk-day-lisbon',
    name: 'Zero-knowledge proofs day',
    short: 'ZK proofs day',
    start: '2026-12-15',
    place: 'Lisbon, Portugal',
    focus: 'crypto',
    host: 'Lattice Works',
    going: 6,
  },
  {
    id: 'p2p-measurement',
    name: 'Peer-to-peer measurement workshop',
    short: 'P2P measurement',
    start: '2027-01-14',
    end: '2027-01-15',
    place: 'Paris, France',
    focus: 'networks',
    host: 'Halden Measurement Group',
    going: 5,
  },
  {
    id: 'commons-summit',
    name: 'Public goods funding summit',
    short: 'Public goods summit',
    start: '2027-02-03',
    place: 'Berlin, Germany',
    focus: 'governance',
    host: 'Protocol Labs Research',
    going: 4,
  },
  {
    id: 'mechanism-seminar',
    name: 'Mechanism design seminar',
    short: 'Mechanism design seminar',
    start: '2027-02-17',
    place: 'Online',
    focus: 'incentives',
    host: 'Northgate Institute',
    going: 11,
  },
  {
    id: 'storage-proofs-meetup',
    name: 'Storage proofs meetup',
    short: 'Storage proofs meetup',
    start: '2027-03-04',
    place: 'Zurich, Switzerland',
    focus: 'networks',
    host: 'Meridian Systems Lab',
    going: 3,
  },
];

/** "Dec 7–8", "Dec 15", "Jan 14–15". */
export function formatEventDates(start: string, end?: string): string {
  const [, sm, sd] = start.split('-').map(Number);
  if (!end) return `${MONTHS[sm - 1]} ${sd}`;
  const [, em, ed] = end.split('-').map(Number);
  return em === sm ? `${MONTHS[sm - 1]} ${sd}–${ed}` : `${MONTHS[sm - 1]} ${sd} – ${MONTHS[em - 1]} ${ed}`;
}

/** The date tile: month and day of the start. */
export function eventDay(start: string): { month: string; day: number } {
  const [, m, d] = start.split('-').map(Number);
  return { month: MONTHS[m - 1], day: d };
}
