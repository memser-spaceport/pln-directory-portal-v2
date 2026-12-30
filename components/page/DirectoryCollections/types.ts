export type PillParams = Record<string, string>;

export interface QuickFilterPill<K extends string = string> {
  key: K;
  label: string;
  count?: number;
  isActive: boolean;
  isDisabled: boolean;
  /** The count has not arrived: the pill keeps room for it, so the row does not wrap when it comes. */
  isCountLoading?: boolean;
  /** Not known yet whether the pill shows at all: it takes its place unseen. */
  isHeld?: boolean;
}

/** A row of a collection card: a member or a team. */
export interface CollectionEntry {
  id: string;
  href: string;
  name: string;
  image: string;
  subline: string;
  /** Team logos sit in a rounded square; member photos in a circle. */
  isSquare?: boolean;
}

export interface DirectoryCollection<K extends string = string> {
  key: K;
  title: string;
  description: string;
  total?: number;
  entries: CollectionEntry[];
  /** The preview has not arrived. The count and the rows are placeholders. */
  isLoading: boolean;
  /** Team logos sit in a rounded square; member photos in a circle. */
  isSquare?: boolean;
}

export interface CollectionPreview {
  entries: CollectionEntry[];
  total: number;
}

export interface StatLabel {
  one: string;
  other: string;
}

export interface SummaryStat {
  key: string;
  value: number;
  label: string;
  /** Teams and Projects open the records behind the figure. Members and Office Hours stay text. */
  href?: string;
}

export interface SummaryHeading {
  title: string;
  description: string;
}

export interface CollectionSummaryData {
  /** Undefined while a deep-linked pill cannot be told apart yet, so no wrong title shows. */
  heading?: SummaryHeading;
  stats?: SummaryStat[];
  isLoading: boolean;
}
