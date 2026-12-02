// LAB-3261 portfolio recap prototype: mock data only.
//
// Every company in the roster is fictional, and every count on the page is
// derived from that roster. The milestones are real, already-public news
// items, each with a link to its public primary source.

export type UpdateType = 'press' | 'social' | 'code' | 'hiring' | 'partnerships' | 'events';

export type FocusArea = 'AI & Robotics' | 'Economies & Governance' | 'Digital Human Rights' | 'Neurotech';

export type Milestone = {
  company: string;
  date: string; // ISO date from the primary source
  kind: 'Capital' | 'Launch' | 'Partnership' | 'Gathering';
  topic: FocusArea;
  headline: string;
  body: string;
  sources: { label: string; url: string }[];
};

// Real, public milestones. Dates follow the primary source.
export const milestones: Milestone[] = [
  {
    company: 'Cryptio',
    date: '2026-03-12',
    kind: 'Capital',
    topic: 'Economies & Governance',
    headline: 'Raised a $45M Series B for digital-asset accounting software.',
    body: 'The round funds finance and accounting tools for companies that hold digital assets.',
    sources: [
      {
        label: 'Alven',
        url: 'https://alven.capital/news/cryptio-secures-45m-series-b-to-scale-financial-infrastructure-for-digital-assets',
      },
    ],
  },
  {
    company: 'Funding the Commons',
    date: '2026-03-14',
    kind: 'Gathering',
    topic: 'Economies & Governance',
    headline: 'Hosted Funding the Commons San Francisco at Frontier Tower.',
    body: 'The organizer lists 145 sessions over two days, March 14 and 15.',
    sources: [{ label: 'Funding the Commons', url: 'https://www.fundingthecommons.io/ftc-frontiertower' }],
  },
  {
    company: 'Consensys',
    date: '2026-04-15',
    kind: 'Partnership',
    topic: 'Economies & Governance',
    headline: 'Announced a partnership with SG-FORGE to bring USDCV to MetaMask.',
    body: 'USD CoinVertible is the Societe Generale-FORGE stablecoin. The source is an announcement, not a launch report.',
    sources: [{ label: 'SG-FORGE', url: 'https://www.sgforge.com/sgf-partners-consensys-usdcv-metamask/' }],
  },
  {
    company: 'Gensyn',
    date: '2026-04-22',
    kind: 'Launch',
    topic: 'AI & Robotics',
    headline: 'Launched Delphi, an information market where AI settles outcomes.',
    body: 'Anyone can create a market. Gensyn pays creator revenue automatically in USDC.',
    sources: [{ label: 'Gensyn', url: 'https://www.gensyn.ai/news/delphi' }],
  },
  {
    company: 'Filebase',
    date: '2026-05-20',
    kind: 'Launch',
    topic: 'Digital Human Rights',
    headline: 'Launched S3-compatible object storage with free egress.',
    body: 'The product includes a built-in CDN. Filebase lists a price of $15 per TB per month.',
    sources: [
      { label: 'Filebase', url: 'https://filebase.com/blog/introducing-filebase-object-storage-with-free-egress/' },
    ],
  },
  {
    company: 'Spexi',
    date: '2026-05-27',
    kind: 'Partnership',
    topic: 'AI & Robotics',
    headline: 'Partnered with Niantic Spatial on city-scale 3D models for physical AI.',
    body: 'The deal combines Spexi drone capture with Niantic Spatial 3D reconstruction.',
    sources: [
      {
        label: 'Spexi',
        url: 'https://www.spexi.com/blog/niantic-spatial-and-spexi-partner-to-turn-drone-imagery-into-intelligence-for-physical-ai',
      },
      { label: 'Niantic Spatial', url: 'https://www.nianticspatial.com/en/blog/spexi' },
    ],
  },
  {
    company: 'Bluesky',
    date: '2026-06-11',
    kind: 'Launch',
    topic: 'Digital Human Rights',
    headline: 'Launched group chats for up to 50 people.',
    body: 'TechCrunch reports the feature as part of a shift toward community features.',
    sources: [
      {
        label: 'TechCrunch',
        url: 'https://techcrunch.com/2026/06/11/bluesky-launches-group-chats-as-company-shifts-focus-to-community-features/',
      },
    ],
  },
  {
    company: 'Prime Intellect',
    date: '2026-06-22',
    kind: 'Launch',
    topic: 'AI & Robotics',
    headline: 'Released prime-rl 0.6.0, an open reinforcement learning framework.',
    body: 'The company says the release supports training at trillion-parameter scale.',
    sources: [{ label: 'Prime Intellect', url: 'https://www.primeintellect.ai/blog/rl-at-1t-scale' }],
  },
  {
    company: 'Prime Intellect',
    date: '2026-07-08',
    kind: 'Capital',
    topic: 'AI & Robotics',
    headline: 'Raised a $130M Series A to build an open AI stack.',
    body: 'Radical Ventures led the round. Prime Intellect says its total funding is now over $150M.',
    sources: [
      { label: 'Prime Intellect', url: 'https://www.primeintellect.ai/blog/series-a' },
      {
        label: 'TechCrunch',
        url: 'https://techcrunch.com/2026/07/08/prime-intellect-raises-130m-series-a-to-help-enterprises-build-their-own-ai-agents/',
      },
    ],
  },
];

// Network context that is not a portfolio result. Public sources only.
export const networkContext: { title: string; body: string; source: { label: string; url: string } }[] = [
  {
    title: 'PL Neuro launched Neuro Atlas on Nov 19.',
    body: 'It tracks neurotech milestones and funding. It is a PL R&D resource. Its entries are outside the portfolio totals.',
    source: { label: 'PL Neuro', url: 'https://www.plneuro.xyz/insights/introducing-neuro-atlas/' },
  },
  {
    title: 'Edge City and Cosmos Institute ran Agent Village in June.',
    body: 'The four-week pilot reported 239 agents and 147 accepted introductions. These are pilot counts only.',
    source: {
      label: 'Cosmos Institute',
      url: 'https://blog.cosmos-institute.org/p/we-gave-a-village-personal-ai-agents',
    },
  },
  {
    title: 'PL published its 2026 H1 update in October.',
    body: 'It mixes results with plans, so this page uses it to find stories, not to count them.',
    source: { label: 'Inside PL video', url: 'https://youtu.be/55bCOYLXfiM' },
  },
];

export type MockCompany = {
  name: string;
  oneLiner: string;
  location: string;
  stage: 'Pre-seed' | 'Seed' | 'Series A' | 'Series B' | 'Series C';
  industries: string[];
  focus: FocusArea[];
  /** Tracked updates by type, in TYPE_ORDER: press, social, code, hiring, partnerships, events. */
  mix: [number, number, number, number, number, number];
};

// Fictional roster. No real company, person or count.
// Every count on the page (lede, focus chart, type tiles, heatmap) comes from this list.
export const mockCompanies: MockCompany[] = [
  {
    name: 'Acorn Mesh',
    oneLiner: 'Peer-to-peer sync for offline-first apps.',
    location: 'Berlin, Germany',
    stage: 'Seed',
    industries: ['Developer Tooling', 'Storage'],
    focus: ['Digital Human Rights'],
    mix: [23, 13, 5, 0, 0, 0],
  },
  {
    name: 'Basalt Compute',
    oneLiner: 'A spot market for idle GPU hours.',
    location: 'Austin, United States',
    stage: 'Series A',
    industries: ['AI', 'Compute'],
    focus: ['AI & Robotics'],
    mix: [37, 20, 5, 0, 0, 1],
  },
  {
    name: 'Cedar Ledger',
    oneLiner: 'Accounting rails for onchain treasuries.',
    location: 'Paris, France',
    stage: 'Series B',
    industries: ['DeFi/Fintech'],
    focus: ['Economies & Governance'],
    mix: [19, 8, 0, 0, 1, 0],
  },
  {
    name: 'Dune Robotics',
    oneLiner: 'Low-cost arms for lab automation.',
    location: 'Boston, United States',
    stage: 'Seed',
    industries: ['Robotics', 'Hardware'],
    focus: ['AI & Robotics'],
    mix: [9, 3, 0, 0, 0, 0],
  },
  {
    name: 'Ember Identity',
    oneLiner: 'Private credentials that people hold in their own wallet.',
    location: 'Toronto, Canada',
    stage: 'Series A',
    industries: ['Decentralized Identity'],
    focus: ['Digital Human Rights'],
    mix: [22, 13, 0, 0, 0, 0],
  },
  {
    name: 'Fathom Bio',
    oneLiner: 'Open datasets for neural interface research.',
    location: 'San Diego, United States',
    stage: 'Pre-seed',
    industries: ['Neurotech', 'DeSci'],
    focus: ['Neurotech'],
    mix: [2, 2, 0, 0, 0, 0],
  },
  {
    name: 'Granite Vaults',
    oneLiner: 'Verifiable cold storage for archives.',
    location: 'Zurich, Switzerland',
    stage: 'Series A',
    industries: ['Storage'],
    focus: ['Digital Human Rights'],
    mix: [8, 10, 3, 0, 1, 0],
  },
  {
    name: 'Harbor Commons',
    oneLiner: 'Tools to fund public goods with quadratic matching.',
    location: 'Lisbon, Portugal',
    stage: 'Seed',
    industries: ['Public Goods'],
    focus: ['Economies & Governance'],
    mix: [13, 4, 0, 0, 0, 0],
  },
  {
    name: 'Iris Agents',
    oneLiner: 'Personal agents that keep data on the device.',
    location: 'London, United Kingdom',
    stage: 'Seed',
    industries: ['AI', 'Privacy'],
    focus: ['AI & Robotics', 'Digital Human Rights'],
    mix: [26, 20, 1, 0, 1, 0],
  },
  {
    name: 'Juniper Proofs',
    oneLiner: 'Fast zero-knowledge proofs for mobile.',
    location: 'Singapore',
    stage: 'Series A',
    industries: ['ZK Proofs', 'Developer Tooling'],
    focus: ['Digital Human Rights'],
    mix: [18, 9, 3, 0, 0, 0],
  },
  {
    name: 'Kestrel Maps',
    oneLiner: 'Drone imagery turned into open 3D maps.',
    location: 'Vancouver, Canada',
    stage: 'Series A',
    industries: ['Robotics', 'Data'],
    focus: ['AI & Robotics'],
    mix: [14, 5, 0, 0, 0, 0],
  },
  {
    name: 'Lumen Social',
    oneLiner: 'A portable social graph for small communities.',
    location: 'Seattle, United States',
    stage: 'Series B',
    industries: ['Social Networking'],
    focus: ['Digital Human Rights'],
    mix: [30, 26, 0, 1, 0, 0],
  },
  {
    name: 'Maple Markets',
    oneLiner: 'Prediction markets for research questions.',
    location: 'New York, United States',
    stage: 'Pre-seed',
    industries: ['DeFi/Fintech', 'AI'],
    focus: ['Economies & Governance'],
    mix: [0, 9, 0, 0, 0, 0],
  },
  {
    name: 'Nimbus Relay',
    oneLiner: 'Content delivery run by community nodes.',
    location: 'Denver, United States',
    stage: 'Seed',
    industries: ['Blockchain Infrastructure'],
    focus: ['Digital Human Rights'],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Orchid Wallet',
    oneLiner: 'A self-custody wallet for teams.',
    location: 'Dubai, UAE',
    stage: 'Seed',
    industries: ['Blockchain Security'],
    focus: ['Economies & Governance'],
    mix: [8, 6, 0, 0, 0, 0],
  },
  {
    name: 'Pine Labs Research',
    oneLiner: 'Open models for scientific text.',
    location: 'Cambridge, United Kingdom',
    stage: 'Pre-seed',
    industries: ['AI', 'DeSci'],
    focus: ['AI & Robotics'],
    mix: [4, 2, 0, 0, 0, 0],
  },
  {
    name: 'Quartz Chain',
    oneLiner: 'A settlement layer for machine payments.',
    location: 'Zug, Switzerland',
    stage: 'Series C',
    industries: ['Blockchain Infrastructure', 'DeFi/Fintech'],
    focus: ['Economies & Governance'],
    mix: [31, 31, 9, 1, 0, 0],
  },
  {
    name: 'Ridge Storage',
    oneLiner: 'S3-compatible storage on open networks.',
    location: 'Miami, United States',
    stage: 'Series A',
    industries: ['Storage', 'Developer Tooling'],
    focus: ['Digital Human Rights'],
    mix: [14, 9, 3, 0, 0, 0],
  },
  {
    name: 'Sable Secure',
    oneLiner: 'Confidential computing for data teams.',
    location: 'Palo Alto, United States',
    stage: 'Series B',
    industries: ['Blockchain Security', 'Privacy'],
    focus: ['Digital Human Rights'],
    mix: [6, 5, 0, 0, 0, 0],
  },
  {
    name: 'Tidal Robotics',
    oneLiner: 'Remote-operated robots for field data.',
    location: 'Shenzhen, China',
    stage: 'Seed',
    industries: ['Robotics'],
    focus: ['AI & Robotics'],
    mix: [1, 0, 0, 0, 0, 0],
  },
  {
    name: 'Umber Vote',
    oneLiner: 'Private voting for DAOs and co-ops.',
    location: 'Buenos Aires, Argentina',
    stage: 'Pre-seed',
    industries: ['Governance'],
    focus: ['Economies & Governance'],
    mix: [0, 3, 0, 0, 0, 0],
  },
  {
    name: 'Vireo Health',
    oneLiner: 'Consent records patients control.',
    location: 'Amsterdam, Netherlands',
    stage: 'Seed',
    industries: ['Health', 'Privacy'],
    focus: ['Digital Human Rights'],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Willow Learn',
    oneLiner: 'Project-based courses for new builders.',
    location: 'Nairobi, Kenya',
    stage: 'Seed',
    industries: ['Education'],
    focus: [],
    mix: [0, 8, 0, 0, 0, 0],
  },
  {
    name: 'Yarrow Data',
    oneLiner: 'A warehouse for open science datasets.',
    location: 'Montreal, Canada',
    stage: 'Series A',
    industries: ['Data', 'DeSci'],
    focus: ['AI & Robotics'],
    mix: [11, 4, 0, 0, 0, 0],
  },
  {
    name: 'Zephyr Nodes',
    oneLiner: 'Managed nodes for many chains.',
    location: 'Tallinn, Estonia',
    stage: 'Series A',
    industries: ['Blockchain Infrastructure'],
    focus: ['Digital Human Rights'],
    mix: [23, 9, 0, 1, 0, 0],
  },
  {
    name: 'Alder Sensors',
    oneLiner: 'Cheap air-quality sensors with signed readings.',
    location: 'Bangalore, India',
    stage: 'Pre-seed',
    industries: ['Hardware', 'Data'],
    focus: [],
    mix: [1, 1, 0, 0, 0, 0],
  },
  {
    name: 'Birch Cloud',
    oneLiner: 'Edge compute priced per request.',
    location: 'Seoul, South Korea',
    stage: 'Series B',
    industries: ['Compute', 'Developer Tooling'],
    focus: ['AI & Robotics'],
    mix: [25, 11, 1, 0, 0, 1],
  },
  {
    name: 'Cobalt Grants',
    oneLiner: 'Milestone-based grant payouts.',
    location: 'Oslo, Norway',
    stage: 'Seed',
    industries: ['Public Goods', 'DeFi/Fintech'],
    focus: ['Economies & Governance'],
    mix: [5, 2, 0, 0, 0, 0],
  },
  {
    name: 'Delta Rights Lab',
    oneLiner: 'Legal tools to keep digital speech free.',
    location: 'Washington, United States',
    stage: 'Seed',
    industries: ['Policy', 'Privacy'],
    focus: ['Digital Human Rights'],
    mix: [11, 7, 0, 0, 0, 0],
  },
  {
    name: 'Elm Inference',
    oneLiner: 'Cheap model serving on shared hardware.',
    location: 'Taipei, Taiwan',
    stage: 'Series A',
    industries: ['AI', 'Compute'],
    focus: ['AI & Robotics'],
    mix: [25, 13, 6, 0, 0, 0],
  },
  {
    name: 'Fern Payroll',
    oneLiner: 'Payroll in stablecoins for remote teams.',
    location: 'Mexico City, Mexico',
    stage: 'Seed',
    industries: ['DeFi/Fintech'],
    focus: ['Economies & Governance'],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Gale Archive',
    oneLiner: 'Web pages kept with signed timestamps.',
    location: 'Dublin, Ireland',
    stage: 'Pre-seed',
    industries: ['Storage', 'Data'],
    focus: ['Digital Human Rights'],
    mix: [0, 5, 0, 0, 0, 0],
  },
  {
    name: 'Hazel Mesh',
    oneLiner: 'Local radio networks for messages without the internet.',
    location: 'Lagos, Nigeria',
    stage: 'Seed',
    industries: ['Hardware', 'Social Networking'],
    focus: ['Digital Human Rights'],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Indigo Oracle',
    oneLiner: 'Price feeds signed by many sources.',
    location: 'Hong Kong',
    stage: 'Series A',
    industries: ['DeFi/Fintech', 'Data'],
    focus: ['Economies & Governance'],
    mix: [14, 10, 0, 0, 0, 0],
  },
  {
    name: 'Jade Neuro',
    oneLiner: 'Sleep data from a soft headband.',
    location: 'Tel Aviv, Israel',
    stage: 'Seed',
    industries: ['Neurotech', 'Hardware'],
    focus: ['Neurotech'],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Kelp Compute',
    oneLiner: 'Batch jobs on spare home computers.',
    location: 'Melbourne, Australia',
    stage: 'Pre-seed',
    industries: ['Compute'],
    focus: ['AI & Robotics'],
    mix: [0, 3, 0, 0, 0, 0],
  },
  {
    name: 'Laurel Chat',
    oneLiner: 'Encrypted group chat for local groups.',
    location: 'Madrid, Spain',
    stage: 'Seed',
    industries: ['Social Networking', 'Privacy'],
    focus: ['Digital Human Rights'],
    mix: [16, 5, 0, 0, 0, 0],
  },
  {
    name: 'Moss Studio',
    oneLiner: 'Design tools for open hardware.',
    location: 'Copenhagen, Denmark',
    stage: 'Pre-seed',
    industries: ['Hardware', 'Developer Tooling'],
    focus: [],
    mix: [0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Nectar DAO Tools',
    oneLiner: 'Treasury dashboards for co-ops.',
    location: 'Cape Town, South Africa',
    stage: 'Seed',
    industries: ['Governance', 'DeFi/Fintech'],
    focus: ['Economies & Governance'],
    mix: [6, 4, 0, 0, 0, 0],
  },
  {
    name: 'Onyx Vision',
    oneLiner: 'Robot vision models trained on open data.',
    location: 'Munich, Germany',
    stage: 'Series A',
    industries: ['Robotics', 'AI'],
    focus: ['AI & Robotics'],
    mix: [14, 11, 4, 0, 0, 0],
  },
];

const TYPE_ORDER: UpdateType[] = ['press', 'social', 'code', 'hiring', 'partnerships', 'events'];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const updatesOf = (c: MockCompany) => sum(c.mix);
const typeTotal = (k: UpdateType) => sum(mockCompanies.map((c) => c.mix[TYPE_ORDER.indexOf(k)]));

/** Total tracked updates for one company. */
export const companyUpdates = updatesOf;

// Sample figures, all derived from the fictional roster above.
export const mockSnapshot = {
  portfolio: mockCompanies.length,
  withUpdate: mockCompanies.filter((c) => updatesOf(c) > 0).length,
  withNonSocial: mockCompanies.filter((c) => updatesOf(c) - c.mix[1] > 0).length,
  updates: sum(mockCompanies.map(updatesOf)),
};

const TYPE_TEXT: Record<UpdateType, { label: string; sub: string }> = {
  press: { label: 'Press and publishing', sub: 'News coverage, network news and company posts' },
  social: { label: 'Social posts', sub: 'Company posts on X, counted apart from press' },
  code: { label: 'Code releases', sub: 'GitHub releases, new repos and packages' },
  hiring: { label: 'Hiring snapshots', sub: 'Open-role counts from job boards' },
  partnerships: { label: 'Partnerships', sub: 'Announced partnerships with a named partner' },
  events: { label: 'Events', sub: 'Events hosted, sponsored or spoken at' },
};

export const updateTypes: { key: UpdateType; label: string; sub: string; total: number }[] = TYPE_ORDER.map((key) => ({
  key,
  ...TYPE_TEXT[key],
  total: typeTotal(key),
}));

export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

// Sample month profile. It spreads each type total over the months; November is a partial month.
const MONTH_WEIGHTS = [3, 4, 5, 5, 6, 8, 8, 7, 10, 16, 6];

/** Split a total over the months with the largest-remainder method, so each row adds up to its tile. */
function spread(total: number): number[] {
  const w = sum(MONTH_WEIGHTS);
  const raw = MONTH_WEIGHTS.map((x) => (total * x) / w);
  const out = raw.map(Math.floor);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < total - sum(out); i += 1) out[order[i][1]] += 1;
  return out;
}

export const mockMonthly = Object.fromEntries(TYPE_ORDER.map((k) => [k, spread(typeTotal(k))])) as Record<
  UpdateType,
  number[]
>;

const FOCUS_ORDER: FocusArea[] = ['Digital Human Rights', 'AI & Robotics', 'Economies & Governance', 'Neurotech'];

// Focus-area options for the grid filter. A company with two focus areas counts in both.
export const mockFocus: { area: FocusArea; updates: number; active: number; companies: number }[] = FOCUS_ORDER.map(
  (area) => {
    const inArea = mockCompanies.filter((c) => c.focus.includes(area));
    return {
      area,
      companies: inArea.length,
      active: inArea.filter((c) => updatesOf(c) > 0).length,
      updates: sum(inArea.map(updatesOf)),
    };
  },
).sort((a, b) => b.companies - a.companies);

export const methodNotes: { title: string; body: string }[] = [
  {
    title: 'Sample data',
    body: 'Every company in the grid is fictional. Every count on the page comes from that sample roster.',
  },
  {
    title: 'Snapshot date',
    body: 'A real version states one snapshot date and the date range of the updates. It makes no full-year claim.',
  },
  {
    title: 'What counts as an update',
    body: 'An update is one public item that the pipeline tracks for a company. Social posts are counted apart from press.',
  },
  {
    title: 'Coverage limits',
    body: 'The pipeline collects public updates automatically. It misses some news and may count one story more than once.',
  },
  {
    title: 'No ranking',
    body: 'The page does not rank companies. The milestones are editorial examples with primary sources.',
  },
  {
    title: 'Funding',
    body: 'Few tracked rounds report an amount, so the page shows no funding total.',
  },
  {
    title: 'LabOS activity',
    body: 'LabOS member activity is not used. Directory use is not a company result.',
  },
  {
    title: 'Privacy',
    body: 'The page holds company-level records and aggregates only. It has no member data.',
  },
];
