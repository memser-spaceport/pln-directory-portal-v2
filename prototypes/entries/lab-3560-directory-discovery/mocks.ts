export const collections = ['Founders', 'Investors', 'Researchers', 'Protocol Labs support'] as const;
export type Collection = (typeof collections)[number];
export type Tier = 'priority' | 'portfolio' | 'other';

export const tierLabels: Record<Tier, string> = {
  priority: 'Priority teams',
  portfolio: 'Portfolio teams',
  other: 'Other teams',
};
export const tiers: Tier[] = ['priority', 'portfolio', 'other'];

type Team = { id: string; name: string; detail: string; tier: Tier; collections: Collection[] };
type Person = { id: string; name: string; role: string; teamId: string; collections: Collection[] };

export const teams: Team[] = [
  {
    id: 'arc',
    name: 'Arc Current',
    detail: 'Open tools for distributed computing.',
    tier: 'priority',
    collections: ['Founders', 'Researchers'],
  },
  {
    id: 'br',
    name: 'Bright Estuary',
    detail: 'Early-stage research and infrastructure fund.',
    tier: 'portfolio',
    collections: ['Investors'],
  },
  {
    id: 'cf',
    name: 'Cedar Fold',
    detail: 'Privacy tools for shared data.',
    tier: 'portfolio',
    collections: ['Founders'],
  },
  {
    id: 'de',
    name: 'Distant Echo',
    detail: 'Open methods for neuroscience.',
    tier: 'other',
    collections: ['Researchers'],
  },
  {
    id: 'fg',
    name: 'Field Glass',
    detail: 'Research tools for autonomous systems.',
    tier: 'priority',
    collections: ['Researchers', 'Founders'],
  },
  {
    id: 'mw',
    name: 'Mock PL Venture Desk',
    detail: 'Fundraising and investor introductions.',
    tier: 'other',
    collections: ['Protocol Labs support', 'Investors'],
  },
  {
    id: 'ml',
    name: 'Mock PL Launch Desk',
    detail: 'Launch support and founder programs.',
    tier: 'other',
    collections: ['Protocol Labs support'],
  },
  {
    id: 'sb',
    name: 'Signal Basin',
    detail: 'Open tools for scientific publishing.',
    tier: 'portfolio',
    collections: ['Founders', 'Researchers'],
  },
  {
    id: 'ts',
    name: 'Tern Systems',
    detail: 'Infrastructure for verified data.',
    tier: 'priority',
    collections: ['Founders'],
  },
];

export const people: Person[] = [
  { id: 'm1', name: 'Ari Vale', role: 'Founder', teamId: 'cf', collections: ['Founders'] },
  { id: 'm2', name: 'Emery Finch', role: 'Research lead', teamId: 'fg', collections: ['Researchers'] },
  { id: 'm3', name: 'Jules Mora', role: 'Investment partner', teamId: 'br', collections: ['Investors'] },
  { id: 'm4', name: 'Kai Arden', role: 'Founder', teamId: 'arc', collections: ['Founders'] },
  { id: 'm5', name: 'Lina Moss', role: 'Researcher', teamId: 'de', collections: ['Researchers'] },
  { id: 'm6', name: 'Remy Lark', role: 'Venture support', teamId: 'mw', collections: ['Protocol Labs support'] },
  { id: 'm7', name: 'Rowan Bell', role: 'Launch support', teamId: 'ml', collections: ['Protocol Labs support'] },
  { id: 'm8', name: 'Sage Reed', role: 'Research founder', teamId: 'sb', collections: ['Founders', 'Researchers'] },
  { id: 'm9', name: 'Tavi Wren', role: 'Founder', teamId: 'ts', collections: ['Founders'] },
];
