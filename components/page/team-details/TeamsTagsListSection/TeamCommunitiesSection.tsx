'use client';

import isEmpty from 'lodash/isEmpty';

import { ITeam } from '@/types/teams.types';

import { isAdminUser } from '@/utils/user/isAdminUser';

import { useGetTeamTagsListOptions } from './hooks/useGetTeamTagsListOptions';
import { useGetTeamTagsListEditOptions } from './hooks/useGetTeamTagsListEditOptions';

import { TeamsTagsListSection } from './TeamsTagsListSection';
import { useCurrentUserStore } from '@/services/auth/store';

interface Props {
  team: ITeam;
}

export function TeamCommunitiesSection(props: Props) {
  const { team } = props;

  const { currentUser } = useCurrentUserStore();
  // Only Directory Admins can change the list; the API keeps the stored one for anyone else (LAB-3763).
  const isAdmin = isAdminUser(currentUser);

  const communityAffiliations = useGetTeamTagsListOptions(team, 'communityAffiliations');
  const availableCommunityAffiliations = useGetTeamTagsListEditOptions('communityAffiliations');

  if (!isEmpty(team?.communityAffiliations) || isAdmin) {
    return (
      <TeamsTagsListSection
        team={team}
        view={{
          canEdit: isAdmin,
          tags: team?.communityAffiliations,
          title: 'Community Affiliations',
          emptyMessage: 'No community affiliations.',
        }}
        edit={{
          title: 'Edit Community Affiliations',
          label: 'Select Community Affiliations',
          placeholder: 'Select the Community Affiliations',
          selectedOptions: communityAffiliations,
          options: availableCommunityAffiliations,
          dataKey: 'communityAffiliations',
        }}
      />
    );
  }

  return null;
}
