import { getMember } from '@/services/members.service';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import MemberDetailsPage, { type ServerMemberResult } from '@/components/page/member-details/MemberDetailsPage';
import { JsonLdScript } from '@/components/core/json-ld/JsonLdScript';
import { buildMemberJsonLd } from '@/services/seo/entity-jsonld';
import { MemberSignalViewTracker } from '@/components/core/MemberSignalViewTracker';
import { MemberProfileViewRecorder } from '@/components/page/member-details/MemberProfileViewRecorder';
import { MemberAgentFromLink } from '@/components/page/member-details/MemberAgentFromLink';
import { getMemberEventsPublic } from '@/services/events/profile-events.service';
import { SHOW_EVENT_DRAWER } from '@/utils/event-drawer';

type PageProps = {
  params: Promise<{ id: string }>;
};

/**
 * The member profile, with the public member fetched here so the profile is in the server HTML (LAB-2922).
 *
 * Only for a signed-out visitor: the public member renders as a signed-out visitor sees it, so a signed-in viewer
 * would be shown the login banner and blurred contacts until their own fetch lands. They get the loader instead.
 * Any failure (a member hidden from the public, an outage) passes nothing and the page loads in the browser as it
 * always has. An unknown member never gets here: the layout answers 404 for it.
 */
export default async function MemberPage({ params }: PageProps) {
  const { id } = await params;
  const { isLoggedIn } = await getCookiesFromHeaders();

  if (isLoggedIn) {
    return (
      <>
        <MemberSignalViewTracker entityType="member" entityId={id} />
        <MemberProfileViewRecorder profileUid={id} />
        <MemberAgentFromLink profileUid={id} />
        <MemberDetailsPage memberId={id} />
      </>
    );
  }

  /* The Events section's past events, fetched without a token so the HTML carries no upcoming plans (LAB-3217,
     design D5). Behind the event drawer flag, like the section. */
  const [result, serverMemberEvents] = await Promise.all([
    getMember(id, { with: 'image,skills,location,teamMemberRoles.team' }, false, undefined, true, true),
    SHOW_EVENT_DRAWER ? getMemberEventsPublic(id) : Promise.resolve(undefined),
  ]);
  const serverMember: ServerMemberResult | undefined =
    'error' in result || !result.data?.formattedData ? undefined : result;

  /* Structured data from the same public member the page renders (LAB-3090); none when it could not be loaded.
     The view recorder sends the visit with the `plVisitorId` cookie in place of a token (LAB-3554, LAB-3572). */
  return (
    <>
      {serverMember && <JsonLdScript data={buildMemberJsonLd(serverMember.data.formattedData)} />}
      <MemberProfileViewRecorder profileUid={id} />
      <MemberDetailsPage memberId={id} serverMember={serverMember} serverMemberEvents={serverMemberEvents} />
    </>
  );
}
