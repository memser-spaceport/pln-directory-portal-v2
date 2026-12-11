import { getActivePill as getDirectoryActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';

import { PillKey, PillParamsByKey, QuickFilterKey } from '../types';
import { PILL_OWNED_PARAMS, SET_PILL_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  pillParamsByKey: PillParamsByKey;
  hiddenKeys?: PillKey[];
}

export function getActivePill(input: Input): QuickFilterKey | null {
  const { params, pillParamsByKey, hiddenKeys } = input;

  return getDirectoryActivePill({
    params,
    pillParamsByKey,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
    hiddenKeys,
  });
}
