import { PillParams } from '@/components/page/DirectoryCollections/types';
import { applyPill as applyDirectoryPill } from '@/components/page/DirectoryCollections/utils/applyPill';

import { PILL_OWNED_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  /** The chosen pill's params; empty for All. */
  pillParams: PillParams;
}

export function applyPill(input: Input): URLSearchParams {
  const { params, pillParams } = input;

  return applyDirectoryPill({ params, pillParams, ownedParams: PILL_OWNED_PARAMS });
}
