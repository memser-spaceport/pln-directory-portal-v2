import { differenceInCalendarDays, format, isSameYear } from 'date-fns';

/**
 * LAB-3472: the date of a Recent chats row (prototype `home-v2-agent-dock` `agentHistory`: "Today", "Yesterday",
 * "3 days ago", "Last week"), from the thread's `updatedAt`, in the member's own time zone. Older chats show the day
 * ("Oct 2", with the year when it is another year). A date the page cannot read shows nothing.
 */
export function recentChatWhen(iso: string, now: Date = new Date()): string {
  const at = iso ? new Date(iso) : null;
  if (!at || Number.isNaN(at.getTime())) return '';
  const days = differenceInCalendarDays(now, at);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return 'Last week';
  return format(at, isSameYear(at, now) ? 'MMM d' : 'MMM d, yyyy');
}
