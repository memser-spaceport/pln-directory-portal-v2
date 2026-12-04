import { stripSearchParam } from '@/components/page/team-details/utils/stripSearchParam';

/** `?edit=` value that opens the team's main edit form on arrival (LAB-3504, the F1 email's profile button). */
export const EDIT_PROFILE_PARAM = 'profile';

/** Drop `?edit=` from the address bar once it has been acted on (see `stripSearchParam`). */
export function stripEditParam() {
  stripSearchParam('edit');
}
