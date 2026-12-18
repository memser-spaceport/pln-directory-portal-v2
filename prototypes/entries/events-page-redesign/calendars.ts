/**
 * Calendars (2026-12-14 standup). Once the Calendar view was renamed Schedule, "calendar" was free for
 * what you follow (Vova: "following sounds like updates"; Anuj: rename the view to Schedule, then use
 * the word). A calendar is a saved set of filters with a name and a description:
 *
 *  - Focus areas: the four production areas, each one a calendar with its own definition (Anuj: "what
 *    is economies and governance", people landing here don't know PL's vocabulary).
 *  - Curated: made by admins (the PL Events team), listed for everyone on the Calendars page.
 *  - Yours: made by a member, private by default (members only / anyone with the link optional).
 *
 * No hand-picked events: rejected at the standup ("too many of them"; only worth it for one conference).
 */

import { CAL_EVENTS, DETAILS, matchesFilters, type CalEvent } from './mocks';

export type CalendarFilters = { focus: string[]; city: string[]; host: string[]; topic: string[] };

export type Visibility = 'private' | 'members' | 'link';

export interface Calendar {
  id: string;
  name: string;
  description: string;
  filters: CalendarFilters;
  /** Curated calendars are the admins'; the rest belong to the member who made them. */
  curated: boolean;
  visibility: Visibility;
}

export const NO_FILTERS: CalendarFilters = { focus: [], city: [], host: [], topic: [] };

/** What each focus area covers, so a visitor who doesn't know PL's vocabulary can tell what they follow. */
export const FOCUS_DESCRIPTIONS: Record<string, string> = {
  'Digital Human Rights':
    'Privacy, censorship resistance and digital identity: tools and policy that keep people in control of their data and speech online.',
  'Economies & Governance':
    'Public goods funding, DAOs, DeSci and mechanism design: new ways to fund, govern and coordinate open research and networks.',
  'AI & Robotics':
    'Decentralized AI, agents, open models and robotics: building AI that is verifiable, open and owned by its users.',
  Neurotech:
    'Brain-computer interfaces, NeuroAI and neural recording: research and companies working on how we understand and connect to the brain.',
};

export const VISIBILITY_OPTIONS: { value: Visibility; label: string; hint: string }[] = [
  { value: 'private', label: 'Private', hint: 'Only you' },
  { value: 'members', label: 'Members', hint: 'Anyone signed in to the directory' },
  { value: 'link', label: 'Anyone with the link', hint: 'Shareable outside the network' },
];

export const visibilityLabel = (v: Visibility) => VISIBILITY_OPTIONS.find((o) => o.value === v)!.label;

/** Mock: the admins' calendars. */
export const CURATED_SEED: Calendar[] = [
  {
    id: 'desci',
    name: 'DeSci across the network',
    description:
      'Journal clubs, city meetups and DeSci Days run by DeSci Labs and the teams working on open science funding and publishing.',
    filters: { ...NO_FILTERS, host: ['DeSci Labs'] },
    curated: true,
    visibility: 'members',
  },
  {
    id: 'founders',
    name: 'Founders & investors',
    description:
      'Founder breakfasts, office hours and demo nights from PL Venture: where portfolio founders meet investors and each other.',
    filters: { ...NO_FILTERS, host: ['PL Venture'] },
    curated: true,
    visibility: 'members',
  },
  {
    id: 'filecoin-builders',
    name: 'Filecoin builders',
    description: 'Community calls, dev summits and storage provider meetups from the Filecoin Foundation.',
    filters: { ...NO_FILTERS, host: ['Filecoin Foundation'] },
    curated: true,
    visibility: 'members',
  },
];

/** Mock: one calendar the member made earlier (it replaces the two-area view they used to follow). */
export const MINE_SEED: Calendar[] = [
  {
    id: 'rights-governance',
    name: 'Rights & governance',
    description: '',
    filters: { ...NO_FILTERS, focus: ['Digital Human Rights', 'Economies & Governance'] },
    curated: false,
    visibility: 'private',
  },
];

export const inCalendar = (e: CalEvent, f: CalendarFilters) =>
  matchesFilters(
    e,
    { going: false, featured: false, mode: [], access: [], focus: f.focus, city: f.city, host: f.host, topic: f.topic },
    new Set(),
  );

export const hasAnyFilter = (f: CalendarFilters) => f.focus.length + f.city.length + f.host.length + f.topic.length > 0;

/** "AI & Robotics · Berlin · Hosted by PL Venture" */
export const filtersSummary = (f: CalendarFilters) =>
  [
    f.focus.join(', '),
    f.city.join(', '),
    f.host.length ? `Hosted by ${f.host.join(', ')}` : '',
    f.topic.length ? f.topic.map((t) => `#${t}`).join(' ') : '',
  ]
    .filter(Boolean)
    .join(' · ');

/** Every host with an event, busiest first, for the create modal. */
export const ALL_HOSTS = (() => {
  const counts = new Map<string, number>();
  CAL_EVENTS.forEach((e) => DETAILS[e.uid].hosts.forEach((h) => counts.set(h, (counts.get(h) ?? 0) + 1)));
  return Array.from(counts.keys()).sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
})();

export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'calendar';
