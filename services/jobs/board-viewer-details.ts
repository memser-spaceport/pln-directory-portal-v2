import { isListedOnCandidates } from '@/components/page/jobs/JobProfileDrawer/candidatesVisibility';
import type { IUserInfo } from '@/types/shared.types';

import {
  areAllJobProfileSectionsFilled,
  deriveBoardViewer,
  isJobAspirant,
  isJobProfileComplete,
  isJobSearchStatus,
  type BoardViewerState,
  type JobSearchStatus,
} from './job-board-viewer';

export interface ListedCandidate {
  name: string;
  role: string;
  imageUrl: string | null;
}

export interface BoardViewerDetails {
  viewer: BoardViewerState;
  jobSearchStatus: JobSearchStatus | null;
  profileComplete: boolean;
  jobAspirant: boolean;
  allSectionsFilled: boolean;
  /** Set when the Candidates page lists this member: what teams see first in the row there. */
  candidate: ListedCandidate | null;
}

/** The member record is the freshest read of access state; the cookie's user info stands in without it. */
export const withMemberRecord = (userInfo: IUserInfo | undefined, member: any): IUserInfo | null =>
  member
    ? {
        ...userInfo,
        signUpSource: member.signUpSource ?? userInfo?.signUpSource,
        accessLevel: member.accessLevel ?? userInfo?.accessLevel,
        rbac: member.rbac ?? userInfo?.rbac,
      }
    : (userInfo ?? null);

/**
 * What the board shows a viewer, from their member record. One place for `useJobBoardViewer` and for the server render
 * of `/jobs` (LAB-3835), so the banner in the HTML is the one the browser keeps.
 */
export function boardViewerDetails(input: {
  isLoggedIn: boolean;
  userInfo: IUserInfo | undefined;
  /** `getMemberInfo`'s record; null while it loads or when it failed. */
  member: any;
  isResolved: boolean;
  /** `undefined` until it is known. It matters for a Job Aspirant only. */
  experienceCount: number | undefined;
}): BoardViewerDetails {
  const { isLoggedIn, member, isResolved, experienceCount } = input;
  const userInfo = withMemberRecord(input.userInfo, member);
  const jobSearchStatus = isJobSearchStatus(member?.jobSearchStatus) ? member.jobSearchStatus : null;
  const profileComplete = isJobProfileComplete(member, jobSearchStatus);
  const jobAspirant = isJobAspirant(userInfo);
  const experienceKnown = !jobAspirant || experienceCount !== undefined;

  return {
    viewer: deriveBoardViewer({ isLoggedIn, userInfo, isResolved, profileComplete }),
    jobSearchStatus,
    profileComplete,
    jobAspirant,
    allSectionsFilled: experienceKnown && areAllJobProfileSectionsFilled(member, jobSearchStatus, experienceCount ?? 0),
    candidate:
      member && isListedOnCandidates(member)
        ? {
            name: member.name ?? '',
            role: (member.mainTeam?.role ?? '').trim() || (member.role ?? '').trim(),
            imageUrl: member.imageUrl ?? null,
          }
        : null,
  };
}
