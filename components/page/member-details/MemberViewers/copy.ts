import type { MemberMissingField } from '@/services/members/member-viewers.service';
import { viewersWindowLabel } from '@/components/page/team-details/TeamViewers/copy';

/** Labels for the missing fields, in the order the card lists them (the M1 email's "Bio · Skills · Office hours"). */
export const MEMBER_MISSING_FIELD_LABELS: Record<MemberMissingField, string> = {
  bio: 'Bio',
  skills: 'Skills',
  officeHours: 'Office hours',
};

const MISSING_ORDER: MemberMissingField[] = ['bio', 'skills', 'officeHours'];

/** The missing fields the page knows, in card order, without repeats. Unknown keys from a newer API are skipped. */
export function knownMemberMissingFields(missing: readonly string[] | null | undefined): MemberMissingField[] {
  const set = new Set(missing ?? []);
  return MISSING_ORDER.filter((field) => set.has(field));
}

/**
 * The line under the title, worded from the API's `windowDays` (30 → "30 days"). `outsideCount` signed-out visitors
 * are part of `total` (LAB-3555); with none the line names members only.
 */
export function profileViewersLine(total: number, windowDays: number | null | undefined, outsideCount = 0): string {
  const window = viewersWindowLabel(windowDays);
  const visitors = Math.max(0, outsideCount);
  if (visitors === 0) {
    if (total === 0) return `No members viewed your profile in the last ${window}.`;
    return `${total} ${total === 1 ? 'member' : 'members'} viewed your profile in the last ${window}.`;
  }
  const members = Math.max(0, total - visitors);
  const visitorPart = `${visitors} ${visitors === 1 ? 'visitor' : 'visitors'} outside the network`;
  if (members === 0) return `${visitorPart} viewed your profile in the last ${window}.`;
  return `${members} ${members === 1 ? 'member' : 'members'} and ${visitorPart} viewed your profile in the last ${window}.`;
}

/**
 * The note under the list. With signed-out visitors counted (LAB-3555) it can no longer say only signed-in members
 * are; worded like the team page's note (LAB-3556), and that wording waits for design.
 */
export function profileCountedNote(outsideCount = 0): string {
  if (outsideCount > 0) {
    return 'Everyone who opened your profile is counted, signed in or not. Someone who came back counts once.';
  }
  return 'Only signed-in members who opened your profile are counted. Someone who came back counts once.';
}
