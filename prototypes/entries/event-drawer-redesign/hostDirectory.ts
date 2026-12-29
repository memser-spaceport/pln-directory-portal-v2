
import { hasRealLogo, hostLogo } from '../events-page-redesign/hostLogos';

/**
 * Hosts matched to the directory (2026-12-10 standup: "If it's hosted by people who are in the
 * directory, we should have the link to their profile … if we can show the logo, it would also be
 * useful"). An event's hosts are free text in the events app. A name that matches a team or a member
 * links to that profile and shows its logo or photo. A name that matches nothing stays plain text
 * with no image, because there is nothing true to show.
 *
 * Mock: an exact match on the name against the lists below. In production this is the backend's
 * lookup by name, and the submit form's host field suggests teams and members as you type.
 */
const DIRECTORY_TEAMS = new Set([
  'Protocol Labs',
  'Filecoin Foundation',
  'IPFS Foundation',
  'PL Venture',
  'DeSci Labs',
  'PL Neurotech',
  'Funding the Commons',
]);

/* Members' own photos (pravatar, as the other people mocks). */
const MEMBER_PHOTOS: Record<string, string> = { 'Kim Laurent': 'https://i.pravatar.cc/96?img=47' };
const DIRECTORY_MEMBERS = new Set(Object.keys(MEMBER_PHOTOS));

export interface HostMatch {
  kind: 'team' | 'member';
  href: string;
  image: string;
  /** A white team mark that needs a dark tile behind it. */
  dark: boolean;
}

export function resolveHost(name: string): HostMatch | null {
  if (DIRECTORY_TEAMS.has(name))
    return { kind: 'team', href: '/prototypes/team-profile', image: hostLogo(name), dark: hasRealLogo(name) };
  if (DIRECTORY_MEMBERS.has(name))
    return { kind: 'member', href: '/prototypes/member-profile', image: MEMBER_PHOTOS[name], dark: false };
  return null;
}
