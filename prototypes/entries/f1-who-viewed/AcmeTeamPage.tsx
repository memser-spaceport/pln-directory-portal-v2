'use client';

/*
 * Acme's team page as its lead sees it: where "Back to Acme" goes, and, with
 * the Focus areas editor open, where "Keep your team profile up to date" goes.
 *
 * Production has no whole-page edit mode for a team: each section edits on its
 * own (the header's Edit swaps in EditTeamDetailsForm, Focus areas has its own
 * Edit). So "opens the team profile in edit mode" (LAB-3504 AC3) is the team
 * page with the first missing section already open in its editor.
 *
 * Of the email's three missing items only Focus areas has an editor on the
 * team page. A team's events are the ones its members are going to (added
 * from their own profiles, see member-events-going/TeamEventsSection), and no
 * team page has a Deals section. With nobody going, Events isn't drawn, as in
 * TeamEventsSection.
 *
 * Reuse map:
 * - Shell: app/teams/[id]/page.module.css, as team-profile and profile-simplified use it.
 * - Back: BackButton's `.backBtn` + glyph (production's team page opens with "Back").
 * - Header: team-profile's TeamDetailsView; owner row: TeamAdminActions (Edit + Delete).
 * - Focus areas: production TeamFocusAreasView; the editor is TeamFocusAreasEdit
 *   transcribed with its save mocked (production's calls the team API). Same
 *   EditFormControls, FormMultiSelect, option and default-value hooks.
 * - Members, Contact: team-profile's TeamMembersView and TeamContactView.
 */

import { useEffect, useMemo, useRef } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import type { ITeam } from '@/types/teams.types';
import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';
import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { EditFormControls } from '@/components/common/profile/EditFormControls';
import { EditFormMobileControls } from '@/components/page/member-details/components/EditFormMobileControls';
import { FormMultiSelect } from '@/components/form/FormMultiSelect';
import { TeamFocusAreasView } from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasView';
import { useGetFocusAreasToDisplay } from '@/components/page/team-details/TeamFocusAreas/hooks/useGetFocusAreasToDisplay';
import { useGetDefaultValues } from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasEdit/hooks/useGetDefaultValues';
import { useGetOptionsPerGroup } from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasEdit/hooks/useGetOptionsPerGroup';
import type { FormValues } from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasEdit/types';
import fae from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasEdit/TeamFocusAreasEdit.module.scss';
import back from '@/components/ui/BackButton/BackButton.module.scss';
import shell from '@/app/teams/[id]/page.module.css';

import { TeamDetailsView } from '../team-profile/TeamDetailsView';
import { TeamAdminActions } from '../team-profile/TeamAdminActions';
import { TeamMembersView } from '../team-profile/TeamMembersView';
import { TeamContactView } from '../team-profile/TeamContactView';
import { MOCK_FOCUS_AREAS } from '../team-profile/mocks';

import { InfoCircleIcon } from '@/components/icons';
import CustomTooltip from '@/components/ui/Tooltip/Tooltip';
import { TeamFollowBlock } from '../team-profile/TeamFollowBlock';
import local from '../team-profile/TeamProfile.module.scss';

import { acmeFacts, acmeFollowers, acmeMembers, acmeTeam, mockTeam, mockViewers, type FocusArea } from './mocks';
import s from './F1WhoViewedPrototype.module.scss';

/** The lead of Acme: what makes Focus areas' Edit show (isTeamLeaderOrAdmin). */
const LEAD = { leadingTeams: [acmeTeam.id] } as unknown as IUserInfo;

const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M11 14L5 8L11 2" stroke="#5E718D" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface Props {
  focusAreas: FocusArea[];
  editingFocus: boolean;
  onEditFocus: (open: boolean) => void;
  onSaveFocus: (areas: FocusArea[]) => void;
  onBack: () => void;
  /** The lead's door from the team page to who viewed it. */
  onOpenViewers: () => void;
}

export function AcmeTeamPage({ focusAreas, editingFocus, onEditFocus, onSaveFocus, onBack, onOpenViewers }: Props) {
  const team = useMemo(() => ({ ...acmeTeam, teamFocusAreas: focusAreas }) as unknown as ITeam, [focusAreas]);
  const focusToDisplay = useGetFocusAreasToDisplay(MOCK_FOCUS_AREAS, focusAreas);
  const focusRef = useRef<HTMLDivElement>(null);

  // Arriving from the CTA: the open editor is what the press was for, so bring it into view.
  useEffect(() => {
    if (editingFocus) focusRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [editingFocus]);

  return (
    <div className={shell.teamDetail}>
      {/* BackButton's markup; its router logic can't see hash views, so the press is local. */}
      <div className={back.subheader}>
        <button type="button" className={back.backBtn} onClick={onBack}>
          <BackIcon /> Back
        </button>
      </div>

      <div className={shell.teamDetail__container}>
        <div className={shell.teamDetail__Container__details}>
          <TeamDetailsView
            team={team}
            facts={acmeFacts}
            headerAction={
              /* team-profile's team-view cluster: Edit/Delete in the corner, the
                 follower stack under it, and the viewers row under that. */
              <div className={local.teamHeaderCluster}>
                <div className={local.adminActionsCorner}>
                  <TeamAdminActions teamName={acmeTeam.name} />
                </div>
                <div className={s.audience}>
                  <TeamFollowBlock count={acmeFollowers.length} followers={acmeFollowers} />
                  {/* Wrapped so the cluster's phone rule (`.subStackRow { order: -2 }`,
                      meant for the follower row) can't lift this above followers. */}
                  <div>
                    <ViewersRow onOpen={onOpenViewers} />
                  </div>
                </div>
              </div>
            }
          />
        </div>

        <div ref={focusRef} className={s.focusAnchor}>
          <DetailsSection editView={editingFocus}>
            {editingFocus ? (
              <FocusAreasEditor team={team} onClose={() => onEditFocus(false)} onSave={onSaveFocus} />
            ) : (
              <TeamFocusAreasView
                team={team}
                userInfo={LEAD}
                focusAreas={focusToDisplay}
                toggleIsEditMode={() => onEditFocus(true)}
              />
            )}
          </DetailsSection>
        </div>

        <div className={shell.teamDetail__container__member}>
          <TeamMembersView team={team} members={acmeMembers as unknown as IMember[]} />
        </div>

        <div className={shell.teamDetail__container__contact}>
          <TeamContactView team={team} />
        </div>
      </div>
    </div>
  );
}

/*
 * The viewers door for team admins (and directory admins): TeamFollowBlock's row, same
 * classes, so the page's two audience facts read as one kind of thing. It opens
 * the viewers page, the one the F1 email lands on, rather than a modal like
 * followers: one list, one place (the email already links to that page). The
 * followers row shows to every teammate; this one only to leads, which the
 * info note says.
 */
function ViewersRow({ onOpen }: { onOpen: () => void }) {
  const n = mockViewers.length;
  const note = `Members who opened this page in the last ${mockTeam.windowDays} days. Only team admins see this.`;
  return (
    <div className={local.subStackRow}>
      <button type="button" className={local.subStack} onClick={onOpen}>
        <span className={local.subAvatars} aria-hidden="true">
          {mockViewers.slice(0, 3).map((v) => (
            <img key={v.id} className={local.subAvatar} src={v.avatar} alt="" loading="lazy" />
          ))}
        </span>
        <span className={local.subCount}>
          <strong>{n}</strong> {n === 1 ? 'viewer' : 'viewers'}
        </span>
      </button>
      <CustomTooltip
        forceTooltip
        content={<span className={local.subPrivacyTip}>{note}</span>}
        trigger={
          <span className={local.subPrivacyIcon} aria-label={note}>
            <InfoCircleIcon width={15} height={15} />
          </span>
        }
      />
    </div>
  );
}

/* TeamFocusAreasEdit, transcribed; only the submit is local. */
function FocusAreasEditor({
  team,
  onClose,
  onSave,
}: {
  team: ITeam;
  onClose: () => void;
  onSave: (areas: FocusArea[]) => void;
}) {
  const defaultValues = useGetDefaultValues({ team, focusAreas: MOCK_FOCUS_AREAS });
  const optionsPerGroup = useGetOptionsPerGroup(MOCK_FOCUS_AREAS);
  const methods = useForm<FormValues>({ defaultValues });

  const onSubmit = (formData: FormValues) => {
    onSave(
      Object.values(formData)
        .flat()
        .map((item) => ({ uid: item.value, title: item.label })),
    );
  };

  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit(onSubmit)}>
        <EditFormControls title="Edit Focus Areas" onClose={onClose}>
          <DetailsSection classes={{ root: fae.areas }}>
            {MOCK_FOCUS_AREAS.map((parent) => (
              <FormMultiSelect
                key={parent.uid}
                name={parent.uid}
                label={parent.title}
                options={optionsPerGroup[parent.uid]}
                placeholder={`Select and add topics within ${parent.title}`}
              />
            ))}
          </DetailsSection>
        </EditFormControls>
        <EditFormMobileControls />
      </form>
    </FormProvider>
  );
}
