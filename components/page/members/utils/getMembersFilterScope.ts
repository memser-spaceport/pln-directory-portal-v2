import { MembersFilterScope } from '../types';
import { MEMBERS_FILTER_SCOPE_LABELS } from '../constants';

export function getMembersFilterScope(params: URLSearchParams): MembersFilterScope {
  const collection = params.get('collection') ?? '';

  return isScopedCollection(collection) ? collection : 'all';
}

function isScopedCollection(value: string): value is Exclude<MembersFilterScope, 'all'> {
  return Object.keys(MEMBERS_FILTER_SCOPE_LABELS).includes(value);
}
