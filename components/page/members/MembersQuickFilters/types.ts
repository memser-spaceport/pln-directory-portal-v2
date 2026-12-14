import { PillParams } from '@/components/page/DirectoryCollections/types';

export type CollectionKey = 'founders' | 'investors' | 'researchers' | 'plStaff';

export type QuickFilterKey = 'all' | CollectionKey | 'recent';

export type PillKey = Exclude<QuickFilterKey, 'all'>;

export type PillParamsByKey = Partial<Record<PillKey, PillParams>>;

export interface PreviewMember {
  id: string;
  name: string;
  image: string | null;
  /** "Team · Role". */
  subline: string;
}

export interface MembersPreview {
  items: PreviewMember[];
  total: number;
}

export type PreviewsByKey = Partial<Record<PillKey, MembersPreview>>;

export interface CollectionDefinition {
  key: CollectionKey;
  title: string;
  description: string;
}

/** A member as `/v1/members-search` sends it, reduced to what a collection card shows. */
export interface MembersSearchMember {
  uid: string;
  name: string;
  role?: string | null;
  image?: { url?: string } | null;
  teamMemberRoles?: { role?: string | null; mainTeam?: boolean; team?: { name?: string } | null }[];
}

export interface MembersStats {
  members: number;
  teams: number;
  officeHoursHeld: number;
  projects: number;
}

export type StatKey = keyof MembersStats;
