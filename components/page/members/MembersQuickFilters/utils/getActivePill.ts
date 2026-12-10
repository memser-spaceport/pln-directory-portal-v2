import { getActivePill as getDirectoryActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';

import { PillParamsByKey, QuickFilterKey } from '../types';
import { PILL_OWNED_PARAMS, SET_PILL_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  pillParamsByKey: PillParamsByKey;
}

export function getActivePill(input: Input): QuickFilterKey | null {
  const { params, pillParamsByKey } = input;

  return getDirectoryActivePill({
    params,
    pillParamsByKey,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
  });
}
