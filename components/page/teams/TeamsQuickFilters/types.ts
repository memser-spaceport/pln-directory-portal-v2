import { CollectionPreview, PillParams } from '@/components/page/DirectoryCollections/types';

export type CollectionKey = 'startups' | 'funds' | 'research';

export type QuickFilterKey = 'all' | CollectionKey | 'recent';

export type PillKey = Exclude<QuickFilterKey, 'all'>;

export type PillParamsByKey = Record<PillKey, PillParams>;

export type PreviewsByKey = Partial<Record<PillKey, CollectionPreview>>;

export interface CollectionDefinition {
  key: CollectionKey;
  title: string;
  description: string;
}

/** A team as `/v1/teams-search` sends it, reduced to what a collection card shows. */
export interface TeamsSearchTeam {
  uid: string;
  name: string;
  logo?: { url?: string | null } | null;
  industryTags?: { title?: string | null }[];
}

export interface TeamsStats {
  teams: number;
  members: number;
  projects: number;
  postsThisMonth: number;
}

export type StatKey = keyof TeamsStats;
