import { usePathname, useSearchParams } from 'next/navigation';

import { EVENTS_LIST_PATH } from '@/utils/constants';
import { IRL_GATHERING_ROUTE } from '@/constants/routes';

export function useGetPathToCompareNotificationLink() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // All Events with an event open is that event's page (LAB-3751).
  const event = pathname === EVENTS_LIST_PATH ? searchParams.get('event') : null;
  if (event) return `${pathname}?event=${encodeURIComponent(event)}`;

  return pathname.includes(IRL_GATHERING_ROUTE) ? `${pathname}?${searchParams.toString()}` : pathname;
}
