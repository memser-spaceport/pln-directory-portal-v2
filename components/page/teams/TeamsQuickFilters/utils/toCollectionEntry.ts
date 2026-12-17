import { PAGE_ROUTES } from '@/utils/constants';
import { CollectionEntry } from '@/components/page/DirectoryCollections/types';

import { TeamsSearchTeam } from '../types';
import { DEFAULT_TEAM_LOGO, SUBLINE_TAG_COUNT } from '../constants';

/** The subline is the team's first industry tags, as its card lists them. */
export function toCollectionEntry(team: TeamsSearchTeam): CollectionEntry {
  const tags = (team.industryTags ?? []).map((tag) => tag.title).filter(Boolean);

  return {
    id: team.uid,
    href: `${PAGE_ROUTES.TEAMS}/${team.uid}`,
    name: team.name,
    image: team.logo?.url || DEFAULT_TEAM_LOGO,
    subline: tags.slice(0, SUBLINE_TAG_COUNT).join(' · '),
    isSquare: true,
  };
}
