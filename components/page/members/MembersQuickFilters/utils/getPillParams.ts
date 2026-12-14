import { PillParamsByKey } from '../types';
import { RECENT_PILL_PARAMS } from '../constants';

/** Each group is one `collection` value. The API owns who is in it. New this month stays `isRecent`. */
export function getPillParams(): PillParamsByKey {
  return {
    founders: { collection: 'founders' },
    investors: { collection: 'investors' },
    researchers: { collection: 'researchers' },
    plStaff: { collection: 'plStaff' },
    recent: RECENT_PILL_PARAMS,
  };
}
