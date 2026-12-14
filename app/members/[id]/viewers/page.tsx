import type { Metadata } from 'next';
import { RedirectType, notFound, redirect } from 'next/navigation';

import { MemberViewersMessage, MemberViewersView } from '@/components/page/member-details/MemberViewers';
import { signInReturnLink } from '@/components/page/team-details/utils/signInReturnLink';
import { SHOW_MEMBER_VIEWERS } from '@/services/members/constants';
import { getMemberViewers } from '@/services/members/member-viewers.service';
import { getMember } from '@/services/members.service';
import { PAGE_ROUTES } from '@/utils/constants';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Who viewed a member's profile in the last 30 days (LAB-3547), opened from the M1 email's "See who viewed you"
 * button. Built like the F1 team viewers page (`app/teams/[id]/viewers`).
 *
 * Who may see the list (only that member, not directory admins) is the API's call, not the page's, like F1: the
 * list is in the HTML only for the member the API allowed, and a 404 from the API (its own switch off, an unknown
 * member) is a real 404.
 */
export default async function MemberViewersPage(props: PageProps) {
  const { id: memberId } = await props.params;

  if (!SHOW_MEMBER_VIEWERS) {
    notFound();
  }

  const { isLoggedIn, authToken } = await getCookiesFromHeaders();
  if (!isLoggedIn) {
    const searchParams = await props.searchParams;
    redirect(
      signInReturnLink(`${PAGE_ROUTES.MEMBERS}/${encodeURIComponent(memberId)}/viewers`, searchParams),
      RedirectType.replace,
    );
  }

  const result = await getMemberViewers(memberId, authToken);

  if (result.kind === 'not-found') {
    notFound();
  }

  if (result.kind === 'ok') {
    return <MemberViewersView data={result.data} />;
  }

  /* The 403 and error bodies carry no member, and the 403 header names them. */
  const memberName = result.kind === 'forbidden' ? await getMemberName(memberId) : null;
  return <MemberViewersMessage memberUid={memberId} memberName={memberName} kind={result.kind} />;
}

/** The public name, from the same cached lookup the members layout makes. `null` when there is none to show. */
async function getMemberName(memberId: string): Promise<string | null> {
  try {
    const result = await getMember(memberId, { with: 'image' }, false, undefined, true);
    if ('error' in result) return null;
    return result.data?.formattedData?.name || null;
  } catch {
    return null;
  }
}

/**
 * `noindex` and no share card: the page names the people who viewed a profile. The title names no one, so a
 * shared tab or history entry gives nothing away.
 */
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Who viewed your profile | Protocol Labs Directory',
    robots: { index: false, follow: false },
  };
}
