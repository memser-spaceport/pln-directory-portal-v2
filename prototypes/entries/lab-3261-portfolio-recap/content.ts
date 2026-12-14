// LAB-3261 portfolio recap prototype: editorial content.
//
// The milestones and the network context are real, already-public news items.
// Each one links to its public primary source.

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

export const updateTypes: { key: UpdateType; label: string; sub: string }[] = [
  { key: 'press', label: 'Press and publishing', sub: 'News coverage, network news and company posts' },
  { key: 'social', label: 'Social posts', sub: 'Company posts on X, counted apart from press' },
  { key: 'code', label: 'Code releases', sub: 'GitHub releases, new repos and packages' },
  { key: 'hiring', label: 'Hiring snapshots', sub: 'Open-role counts from job boards' },
  { key: 'partnerships', label: 'Partnerships', sub: 'Announced partnerships with a named partner' },
  { key: 'events', label: 'Events', sub: 'Events hosted, sponsored or spoken at' },
];
