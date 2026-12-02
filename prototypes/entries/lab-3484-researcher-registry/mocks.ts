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
};

export const RESEARCHERS: Researcher[] = [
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
      { title: 'vc-bench: reproducible commitment benchmarks', kind: 'Code', year: 2026, coauthorIds: ['daniel-okafor'] },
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
      summary: 'Hana designs a key setup for threshold BLS that needs no trusted party. She targets bridges with many signers.',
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
      summary: 'Mei-Lin simulates how collateral and sample rates change provider behavior. She models honest and lazy providers.',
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
      summary: 'Priya interviews funded researchers about impact reviews. She drafts a review method that they also accept.',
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

/** The visitor's LabOS identity when the preview is set to "Has a LabOS profile". Fictional. */
export const MOCK_LABOS_IDENTITY = {
  name: 'Alex Rivera',
  email: 'alex.rivera@example.com',
  affiliation: 'Example Research Collective',
};

export type VisitorMode = 'new' | 'member';

export const VISITOR_OPTIONS: { value: VisitorMode; label: string }[] = [
  { value: 'new', label: 'New visitor' },
  { value: 'member', label: 'Has a LabOS profile' },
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
