import { decodeFilterValues } from '@/services/filters/decodeFilterValues';

import { PillParams } from '../types';
import { ALL_PILL } from '../constants';

interface Input<K extends string> {
  params: URLSearchParams;
  pillParamsByKey: Partial<Record<K, PillParams>>;
  ownedParams: readonly string[];
  /** Multi-value params, compared as sets: the rail's checkboxes may write them in another order. */
  setParams: readonly string[];
  /** Pills not shown: their params match no pill. */
  hiddenKeys?: K[];
}

/** All when no pill-owned param is set; a pill when the owned params are exactly its own; otherwise none. */
export function getActivePill<K extends string>(input: Input<K>): K | typeof ALL_PILL | null {
  const { params, pillParamsByKey, ownedParams, setParams, hiddenKeys = [] } = input;

  const owned = readOwnedParams(params, ownedParams);
  if (!Object.keys(owned).length) {
    return ALL_PILL;
  }

  const entries = Object.entries(pillParamsByKey) as [K, PillParams | undefined][];
  const match = entries.find(
    ([key, pillParams]) => !hiddenKeys.includes(key) && pillParams && isSameParams({ owned, pillParams, setParams }),
  );

  return match ? match[0] : null;
}

function readOwnedParams(params: URLSearchParams, ownedParams: readonly string[]): PillParams {
  const owned: PillParams = {};
  ownedParams.forEach((key) => {
    const value = params.get(key);
    if (value && value !== 'false') {
      owned[key] = value;
    }
  });

  return owned;
}

interface SameParamsInput {
  owned: PillParams;
  pillParams: PillParams;
  setParams: readonly string[];
}

function isSameParams(input: SameParamsInput): boolean {
  const { owned, pillParams, setParams } = input;

  const keys = Object.keys(pillParams);
  if (keys.length !== Object.keys(owned).length) {
    return false;
  }

  return keys.every((key) => {
    if (owned[key] === undefined) {
      return false;
    }
    return setParams.includes(key) ? isSameSet(owned[key], pillParams[key]) : owned[key] === pillParams[key];
  });
}

function isSameSet(a: string, b: string): boolean {
  const left = new Set(decodeFilterValues(a));
  const right = decodeFilterValues(b);

  return left.size === new Set(right).size && right.every((value) => left.has(value));
}
