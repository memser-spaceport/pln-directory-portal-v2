import { MembersSearchMember, PreviewMember } from '../types';

/** "Team · Role" reads the main team, as the member card does. */
export function toPreviewMember(member: MembersSearchMember): PreviewMember {
  const mainTeam = member.teamMemberRoles?.find((teamRole) => teamRole.mainTeam);
  const role = mainTeam?.role || member.role;

  return {
    id: member.uid,
    name: member.name,
    image: member.image?.url ?? null,
    subline: [mainTeam?.team?.name, role].filter(Boolean).join(' · '),
  };
}
