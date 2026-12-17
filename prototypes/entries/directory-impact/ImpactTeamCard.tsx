'use client';

import Image from 'next/image';

import TeamsTagsList from '@/components/page/teams/teams-tags-list';
import type { ITag } from '@/types/teams.types';

// Production's card stylesheet, plus the teams listing prototype's card fixes
// (full-height card, mobile two-up), so this card sits in the grid exactly as the
// teams entry's does.
import s from '@/components/page/teams/TeamList/components/TeamGridView/TeamGridView.module.scss';
import teamsLocal from '../teams/TeamsPrototype.module.scss';
import { placeholderLogo } from '../teams/placeholderLogo';
import local from './DirectoryImpact.module.scss';

import type { ReactNode } from 'react';
import { isWhiteMarkLogo, type ImpactTeam } from './mocks';

/**
 * COPY-SIMPLIFY of the teams entry's `TeamCardView` (itself production's
 * `TeamGridView`): logo band, name, description, two tags — plus the fact line
 * the member card carries, so the two directories explain their order the same
 * way. Dropped: the news-count corner chip and its modes, which the teams entry
 * owns and this proposal doesn't change; the inactive state (see mocks.ts).
 */
export function ImpactTeamCard({ team, line }: { team: ImpactTeam; line: ReactNode }) {
  const profile = team.logo ?? placeholderLogo(team.name);
  const hasTags = (team.industryTags ?? []).length > 0;
  const inked = isWhiteMarkLogo(profile);

  return (
    <div className={`${s.grid} ${teamsLocal.teamCard} ${hasTags ? '' : teamsLocal.teamCardNoTags}`}>
      <div className={s.profileContainer}>
        {/* White-mark logos (see TEAM_LOGOS) are inked dark by a filter, which
            would blacken production's tile too — so the tile is drawn behind
            them with the same class, and the image goes transparent on top. */}
        {inked && <div className={s.profileImage} aria-hidden />}
        <Image
          alt="profile"
          height={72}
          width={72}
          layout="intrinsic"
          loading="eager"
          priority
          src={profile}
          className={`${s.profileImage} ${inked ? local.inkedLogo : ''}`}
        />
      </div>
      <div className={`${s.detailsContainer} ${local.teamDetails}`}>
        <div className={s.teamDetail}>
          <h2 className={s.teamName}>{team.name}</h2>
          <p className={s.teamDesc}>{team.shortDescription}</p>
        </div>
        <div className={s.tagsDesc}>
          <TeamsTagsList tags={team.industryTags as ITag[]} noOfTagsToShow={2} />
        </div>
        <div className={s.tagsMob}>
          <TeamsTagsList tags={team.industryTags as ITag[]} noOfTagsToShow={1} />
        </div>
        {line}
      </div>
    </div>
  );
}
