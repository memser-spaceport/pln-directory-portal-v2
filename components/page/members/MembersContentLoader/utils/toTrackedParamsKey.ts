import { MEMBERS_TRACKED_PARAMS } from '../../constants';

/** The params the URL sync writes, as one comparable string; an empty value counts as unset, as the sync drops it. */
export function toTrackedParamsKey(params: URLSearchParams): string {
  return MEMBERS_TRACKED_PARAMS.map((key) => `${key}=${params.get(key) ?? ''}`).join('&');
}
