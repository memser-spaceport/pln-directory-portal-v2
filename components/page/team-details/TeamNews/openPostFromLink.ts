import { stripSearchParam } from '@/components/page/team-details/utils/stripSearchParam';

/** `?post=` value that opens the team news post form on arrival (LAB-3534, the F1 email's "Post team updates"). */
export const POST_NEWS_PARAM = 'news';

/** Drop `?post=` from the address bar once it has been acted on (see `stripSearchParam`). */
export function stripPostParam() {
  stripSearchParam('post');
}
