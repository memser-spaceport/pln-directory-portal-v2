import { cookies } from 'next/headers';

import { getParsedValue } from './common.utils';

export type ForumErrorInfo = {
  status: string;
  statusText: string;
};

export type ForumFetchResult = { data: Response; error: null } | { data: null; error: ForumErrorInfo };

type ForumFetchOptions = {
  // The forum answers 401 to guests on these endpoints, so skip the call when there is no token.
  requireAuth?: boolean;
};

export async function fetchForumActivity(url: string, options: ForumFetchOptions = {}): Promise<ForumFetchResult> {
  const cookieStore = await cookies();
  const authToken = getParsedValue(cookieStore.get('authToken')?.value);

  if (options.requireAuth && !authToken) {
    return { data: null, error: { status: '401', statusText: 'Unauthorized' } };
  }

  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    credentials: 'include',
  });

  if (!response?.ok) {
    return {
      data: null,
      error: {
        status: String(response?.status ?? 500),
        statusText: response?.statusText ?? 'Unknown error',
      },
    };
  }

  return { data: response, error: null };
}
