'use client';

import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';

import { isMemberAvailableToConnect, parseMemberLocation } from '@/utils/member.utils';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { MemberAccessBadges } from '@/components/common/AccessLevelBadges/MemberAccessBadges';

// Production's card stylesheet, imported verbatim.
import s from '@/components/page/members/MemberCard/MemberCard.module.scss';
import local from './DirectoryImpact.module.scss';

import type { ImpactMember } from './mocks';

const Tooltip = dynamic(() => import('@/components/core/tooltip/tooltip').then((mod) => mod.Tooltip));

interface Props {
  member: ImpactMember;
  /** The card's bottom line: why follow, or the ranking facts. */
  line: ReactNode;
}

/**
 * COPY-SIMPLIFY of production `MemberGridView` (member-grid-view.tsx), markup and
 * stylesheet 1:1, with one addition: a fact line at the bottom of the white body
 * saying what this member has done in the network — the visible working of the
 * impact order, in words rather than a score.
 *
 * Dropped: the "Frequently Booked" badge variant, which only shows under the
 * office-hours filter this page doesn't have; the logged-out branch (the page is
 * shown signed in).
 */
export function ImpactMemberCard({ member, line }: Props) {
  const mainTeam = member.mainTeam;
  const otherTeams = member.teams
    .filter((team) => !team.mainTeam)
    .map((team) => team.name)
    .sort();
  const role = member.mainTeam?.role || member.role || '';
  const location = parseMemberLocation(member.location as never);
  const isTeamLead = member.teamLead;
  const defaultAvatarImage = useDefaultAvatar(member.name);
  const profileUrl = member.profile ?? defaultAvatarImage;
  const isAvailableToConnect = isMemberAvailableToConnect(member);

  return (
    <>
      <div className={`${s.root} ${local.memberCard}`}>
        <div className={s.top}>
          <div className={s.avatarWrapper}>
            <div className={`${isTeamLead ? 'gradiant-border-rounded' : ''} ${s.outerRing}`}>
              <Image
                alt="profile"
                loading="eager"
                height={72}
                width={72}
                layout="intrinsic"
                priority
                className={s.avatar}
                src={profileUrl}
              />
              {isTeamLead && (
                <Tooltip
                  asChild
                  trigger={
                    <img
                      loading="lazy"
                      className="impact-member__lead"
                      height={20}
                      width={20}
                      src="/icons/badge/team-lead.svg"
                      alt="Team lead"
                    />
                  }
                  content="Team Lead"
                />
              )}
            </div>
          </div>
        </div>
        <div className={`${s.detailsSection} ${local.memberDetails}`}>
          {isAvailableToConnect && (
            <div className={s.availableToConnectBadge}>
              <CalendarIcon /> Available to connect
            </div>
          )}
          <div className={s.content}>
            <h3 className={s.primaryText}>{member.name}</h3>
            <MemberAccessBadges isJobAspirant={false} className={s.accessBadge} />
            <div className={s.positionDetails}>
              <div className={s.secondaryText}>
                <span className={s.teamName} title={mainTeam?.name}>
                  {mainTeam?.name}{' '}
                </span>
                {member.teams.length > 2 && (
                  <Tooltip
                    asChild
                    trigger={
                      <button onClick={(e) => e.preventDefault()} className="impact-member__teams-count">
                        +{member.teams.length - 1}
                      </button>
                    }
                    content={otherTeams.join(', ')}
                  />
                )}
              </div>
              <p className={s.secondaryText}>{role}&nbsp;</p>
            </div>
            <div className={s.locationWrapper}>
              {location ? (
                <>
                  <LocationIcon />
                  <p className={s.tertiaryText}>{location}</p>
                </>
              ) : (
                '-'
              )}
            </div>
          </div>
          {line}
        </div>
      </div>

      {/* Production's styled-jsx block, copied. */}
      <style jsx>{`
        .impact-member__lead {
          position: absolute;
          border: 1px solid #e2e8f0;
          border-radius: 100%;
          right: 23px;
          top: 11px;
          display: none;
        }
        .impact-member__teams-count {
          font-size: 10px;
          font-weight: 500;
          line-height: 12px;
          padding: 2px 4px;
          background: #f1f5f9;
          border-radius: 100%;
          display: inline-flex;
          color: #475569;
          min-height: 16px;
          min-width: 16px;
          cursor: default;
          align-items: center;
          justify-content: center;
          border: none;
        }
        @media (min-width: 1024px) {
          .gradiant-border-rounded {
            border: double 1px transparent;
            border-radius: 50%;
            background-image:
              linear-gradient(rgb(248 250 252), rgb(248 250 252)), linear-gradient(to right, #427dff, #44d5bb);
            background-origin: border-box;
            background-clip: content-box, border-box;
          }
          .impact-member__lead {
            display: block;
          }
        }
      `}</style>
    </>
  );
}

/** One line, facts joined by a middle dot. Shared by both cards. */
export function FactLine({ facts }: { facts: string[] }) {
  if (!facts.length) return null;
  return (
    <p className={local.facts}>
      {facts.map((f, i) => (
        <span key={f}>
          {i > 0 && <span className={local.factDot} aria-hidden="true">·</span>}
          {f}
        </span>
      ))}
    </p>
  );
}

const CalendarIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M9.75 1.5H8.625V1.125a.375.375 0 0 0-.75 0V1.5h-3.75V1.125a.375.375 0 0 0-.75 0V1.5H2.25a.75.75 0 0 0-.75.75v7.5a.75.75 0 0 0 .75.75h7.5a.75.75 0 0 0 .75-.75v-7.5a.75.75 0 0 0-.75-.75Zm-6.375.75v.375a.375.375 0 0 0 .75 0V2.25h3.75v.375a.375.375 0 0 0 .75 0V2.25h1.125v1.5h-7.5v-1.5h1.125Zm6.375 7.5h-7.5V4.5h7.5v5.25Z"
      fill="#1B4DFF"
    />
  </svg>
);

const LocationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M8 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm0 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0-7a5.506 5.506 0 0 0-5.5 5.5c0 1.963.907 4.043 2.625 6.016a15.9 15.9 0 0 0 2.59 2.393.5.5 0 0 0 .574 0 15.9 15.9 0 0 0 2.586-2.393C12.59 10.543 13.5 8.463 13.5 6.5A5.506 5.506 0 0 0 8 1Zm0 12.875C6.967 13.063 3.5 10.078 3.5 6.5a4.5 4.5 0 0 1 9 0c0 3.577-3.467 6.563-4.5 7.375Z"
      fill="#455468"
    />
  </svg>
);
