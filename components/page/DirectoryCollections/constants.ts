export const ALL_PILL = 'all' as const;

export const COLLECTION_PREVIEW_LIMIT = 3;

/** One placeholder row per preview slot while a card's preview loads. */
export const ENTRY_PLACEHOLDERS = Array.from({ length: COLLECTION_PREVIEW_LIMIT }, (_, index) => index);

export const COUNT_ONLY_LIMIT = 1;

/** Members and Teams both show four figures in a collection header: one placeholder each while they load. */
export const STAT_PLACEHOLDERS = [0, 1, 2, 3];

/** New this month shows only once its set has at least this many results. */
export const RECENT_PILL_MIN_TOTAL = 10;
