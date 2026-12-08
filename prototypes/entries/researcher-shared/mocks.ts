// Shared mock data for the Researcher directory (researcher-directory) and the
// Research profile (researcher-profile). LAB-3484, with LAB-3482 as input.
//
// Field rules this data follows (from the LAB-3482 recommendation):
// - Required: LabOS identity + affiliation (reused), ONE current research line, at least ONE topic.
// - Optional: methods/tools, 1–3 public work links, ORCID, and collaboration intent
//   (open problem / expertise offered / help sought), and an office hours booking link.
// - Work is linked, never copied: each item is title + type + year + where it lives.
// All people below are fictional.

export type WorkType = 'Paper' | 'Preprint' | 'Technical note' | 'Code' | 'Dataset';

export interface ResearchWork {
  title: string;
  type: WorkType;
  year: number;
  /** Where the link goes — shown so it's clear the profile links out, not hosts. */
  host: string;
  url: string;
}

export interface Researcher {
  id: string;
  name: string;
  initials: string;
  /** From the LabOS member profile. */
  role: string;
  team: string;
  location?: string;
  /** Required: one current research line, written as the question being worked on. */
  researchLine: string;
  /** ISO date the research line was last changed — recency matters to peers. */
  updatedAt: string;
  /** Required: at least one. */
  topics: string[];
  methods: string[];
  /** 0–3 selected public works. */
  works: ResearchWork[];
  orcid?: string;
  openProblem?: string;
  offers?: string;
  seeks?: string;
  /**
   * The member's office hours booking link. Contact matches the other
   * profiles: Schedule Meeting with one, Request an intro without.
   */
  officeHours?: string;
}

export const RESEARCHERS: Researcher[] = [
  {
    id: 'amara-osei',
    name: 'Amara Osei',
    initials: 'AO',
    role: 'Research Scientist',
    team: 'CryptoNet Lab',
    location: 'Lisbon, Portugal',
    researchLine: 'Can we make vector commitments small enough to verify state on a phone in under 50 ms?',
    updatedAt: '2026-11-18',
    topics: ['Vector commitments', 'Light clients', 'Zero-knowledge proofs'],
    methods: ['Formal proofs', 'Rust', 'Benchmarking'],
    works: [
      {
        title: 'Aggregatable Subvector Commitments for Stateless Clients',
        type: 'Preprint',
        year: 2026,
        host: 'eprint.iacr.org',
        url: 'https://eprint.iacr.org',
      },
      {
        title: 'vc-bench: reproducible commitment benchmarks',
        type: 'Code',
        year: 2026,
        host: 'github.com',
        url: 'https://github.com',
      },
      {
        title: 'Notes on proof size vs. verifier time',
        type: 'Technical note',
        year: 2025,
        host: 'hackmd.io',
        url: 'https://hackmd.io',
      },
    ],
    orcid: '0000-0002-1825-0097',
    openProblem: 'Updating a commitment when many keys change at once still costs too much for mobile clients.',
    offers: 'Reviewing proof systems and commitment schemes before you write them up.',
    seeks: 'A mobile engineer to profile verification on real low-end Android devices.',
  },
  {
    id: 'jonas-whitfield',
    name: 'Jonas Whitfield',
    initials: 'JW',
    role: 'Network Researcher',
    team: 'ProbeLab',
    location: 'Berlin, Germany',
    researchLine: 'How much of the IPFS DHT churn comes from short-lived cloud nodes, and does it hurt lookup latency?',
    updatedAt: '2026-11-25',
    topics: ['Peer-to-peer networks', 'DHT', 'Network measurement'],
    methods: ['Network crawlers', 'Go', 'Time-series analysis'],
    works: [
      {
        title: 'Weekly DHT churn and lookup latency, 2024–2026',
        type: 'Dataset',
        year: 2026,
        host: 'probelab.io',
        url: 'https://probelab.io',
      },
      {
        title: 'Design and Evaluation of IPFS: A Storage Layer for the Decentralized Web',
        type: 'Paper',
        year: 2022,
        host: 'dl.acm.org',
        url: 'https://dl.acm.org',
      },
    ],
    openProblem: 'We can see churn but cannot yet tell which node operators cause it.',
    seeks: 'Someone who has worked with cloud provider IP ranges and attribution.',
  },
  {
    id: 'mei-lin-zhao',
    name: 'Mei-Lin Zhao',
    initials: 'MZ',
    role: 'PhD Researcher',
    team: 'Filecoin Foundation fellow',
    location: 'Singapore',
    researchLine: 'Which incentive designs keep storage providers honest when proofs are checked less often?',
    updatedAt: '2026-10-02',
    topics: ['Mechanism design', 'Storage proofs', 'Cryptoeconomics'],
    methods: ['Game-theoretic modelling', 'Agent-based simulation', 'Python'],
    works: [
      {
        title: 'Sampling Rates and Collateral in Proof-of-Storage Markets',
        type: 'Preprint',
        year: 2026,
        host: 'arxiv.org',
        url: 'https://arxiv.org',
      },
    ],
    orcid: '0000-0001-5109-3700',
    offers: 'Building agent-based simulations of token incentives.',
    officeHours: 'https://calendly.com/example/mei-lin-zhao',
  },
  {
    id: 'daniel-okafor',
    name: 'Daniel Okafor',
    initials: 'DO',
    role: 'Research Engineer',
    team: 'Lurk Lab',
    location: 'Lagos, Nigeria',
    researchLine: 'Can a folding-scheme prover run inside a browser tab without a server?',
    updatedAt: '2026-11-09',
    topics: ['Zero-knowledge proofs', 'Folding schemes', 'WebAssembly'],
    methods: ['Rust', 'WebAssembly', 'Profiling'],
    works: [
      {
        title: 'nova-wasm: a browser prover experiment',
        type: 'Code',
        year: 2026,
        host: 'github.com',
        url: 'https://github.com',
      },
    ],
    offers: 'Help porting Rust provers to WebAssembly.',
    seeks: 'A cryptographer to check that our memory trade-offs keep the scheme sound.',
  },
  {
    id: 'priya-raman',
    name: 'Priya Raman',
    initials: 'PR',
    role: 'Senior Researcher',
    team: 'Protocol Labs Research',
    location: 'Toronto, Canada',
    researchLine: 'How should a network fund public-goods research without a committee picking winners?',
    updatedAt: '2026-08-14',
    topics: ['Public goods funding', 'Governance'],
    methods: ['Interviews', 'Case studies', 'Policy analysis'],
    works: [
      {
        title: 'Retroactive Funding in Practice: Five Rounds Reviewed',
        type: 'Technical note',
        year: 2025,
        host: 'research.protocol.ai',
        url: 'https://research.protocol.ai',
      },
      {
        title: 'Plural Funding Mechanisms for Open Research',
        type: 'Paper',
        year: 2024,
        host: 'ssrn.com',
        url: 'https://ssrn.com',
      },
    ],
    openProblem: 'Nobody has a fair way to judge research impact that the funded researchers also accept.',
    offers: 'Designing interview studies and writing them up.',
  },
  {
    // Minimum profile: only the required fields. Shows what the profile looks like
    // when every optional field is skipped.
    id: 'tomas-ferreira',
    name: 'Tomás Ferreira',
    initials: 'TF',
    role: 'Engineer',
    team: 'Saturn',
    researchLine: 'Where does CDN cache placement stop paying off for content-addressed data?',
    updatedAt: '2026-11-28',
    topics: ['Content delivery'],
    methods: [],
    works: [],
  },
  {
    id: 'hana-sato',
    name: 'Hana Sato',
    initials: 'HS',
    role: 'Research Scientist',
    team: 'CryptoNet Lab',
    location: 'Tokyo, Japan',
    researchLine: 'Can threshold signatures replace the trusted relays in cross-chain bridges?',
    updatedAt: '2026-09-21',
    topics: ['Threshold cryptography', 'Bridges', 'Light clients'],
    methods: ['Formal proofs', 'TLA+'],
    works: [
      {
        title: 'tla-bridge: TLA+ specs for relay-free bridges',
        type: 'Code',
        year: 2026,
        host: 'github.com',
        url: 'https://github.com',
      },
      {
        title: 'Threshold BLS Without a Dealer, Revisited',
        type: 'Paper',
        year: 2025,
        host: 'eprint.iacr.org',
        url: 'https://eprint.iacr.org',
      },
    ],
    orcid: '0000-0003-1415-9265',
    seeks: 'Bridge operators willing to share failure reports from the last two years.',
  },
];

export const DIRECTORY_PATH = '/prototypes/researcher-directory';
export const PROFILE_PATH = '/prototypes/researcher-profile';

export const profileHref = (id: string) => `${PROFILE_PATH}?id=${id}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Fixed "today" so server and client render the same relative text.
const TODAY = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;

/** "Updated 3 days ago" / "Updated 2 weeks ago" / "Updated Aug 2026" — recency is what peers check. */
export function formatUpdated(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const days = Math.round((TODAY - Date.UTC(y, m - 1, d)) / DAY);
  if (days <= 0) return 'Updated today';
  if (days === 1) return 'Updated yesterday';
  if (days < 7) return `Updated ${days} days ago`;
  if (days < 14) return 'Updated last week';
  if (days < 45) return `Updated ${Math.round(days / 7)} weeks ago`;
  return `Updated ${MONTHS[m - 1]} ${y}`;
}

export const hasIntent = (r: Researcher) => Boolean(r.openProblem || r.offers || r.seeks);
