export interface TeamEventAttendanceTarget {
  teamUid: string;
  eventUid: string;
}

export interface TeamEventAttendanceMember {
  uid: string;
  name: string;
  imageUrl: string | null;
}

export interface TeamEventAttendance {
  /** The team's current members, sorted by name. */
  members: TeamEventAttendanceMember[];
  memberUids: string[];
  /** Going with a role or an association on this event: they stay going, so their rows are locked. */
  lockedUids: string[];
}

export interface SavedTeamEventAttendance {
  memberUids: string[];
  added: string[];
  removed: string[];
}

export interface SaveTeamEventAttendanceInput extends TeamEventAttendanceTarget {
  /** The full set of the team's members going; anyone left out is removed from this event. */
  memberUids: string[];
}
