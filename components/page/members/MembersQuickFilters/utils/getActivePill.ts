import { decodeFilterValues } from '@/services/filters/decodeFilterValues';

import { PillKey, PillParams, PillParamsByKey, QuickFilterKey } from '../types';
import { ALL_PILL, PILL_OWNED_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  pillParamsByKey: PillParamsByKey;
}

/** All when no pill-owned param is set; a pill when the owned params are exactly its own; otherwise none. */
export function getActivePill(input: Input): QuickFilterKey | null {
  const { params, pillParamsByKey } = input;

  const owned = readOwnedParams(params);
  if (!Object.keys(owned).length) {
    return ALL_PILL;
  }

  const entries = Object.entries(pillParamsByKey) as [PillKey, PillParams | undefined][];
  const match = entries.find(([, pillParams]) => pillParams && isSameParams(owned, pillParams));

  return match ? match[0] : null;
}

function readOwnedParams(params: URLSearchParams): PillParams {
  const owned: PillParams = {};
  PILL_OWNED_PARAMS.forEach((key) => {
    const value = params.get(key);
    if (value && value !== 'false') {
      owned[key] = value;
    }
  });

  return owned;
}

function isSameParams(owned: PillParams, pillParams: PillParams): boolean {
  const keys = Object.keys(pillParams);
  if (keys.length !== Object.keys(owned).length) {
    return false;
  }

  return keys.every((key) => owned[key] !== undefined && isSameValue(key, owned[key], pillParams[key]));
}

/** Roles are a set: the rail's Roles checkboxes may write them in another order. */
function isSameValue(key: string, a: string, b: string): boolean {
  if (key !== 'roles') {
    return a === b;
  }

  const left = new Set(decodeFilterValues(a));
  const right = decodeFilterValues(b);

  return left.size === new Set(right).size && right.every((role) => left.has(role));
}
