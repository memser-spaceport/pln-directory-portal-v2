import { MembersFilterSection } from '../types';
import { MEMBERS_FILTER_SECTIONS, MEMBERS_FILTER_SECTION_PARAMS } from '../constants';
import { getMembersFilterScope } from './getMembersFilterScope';

/** Removes the filters the params' collection does not offer, so no hidden filter keeps narrowing its list. */
export function dropUnofferedFilters(params: URLSearchParams): URLSearchParams {
  const offered = paramsOf(MEMBERS_FILTER_SECTIONS[getMembersFilterScope(params)]);
  const next = new URLSearchParams(params);

  paramsOf(Object.keys(MEMBERS_FILTER_SECTION_PARAMS) as MembersFilterSection[])
    .filter((key) => !offered.includes(key))
    .forEach((key) => next.delete(key));

  return next;
}

function paramsOf(sections: MembersFilterSection[]): string[] {
  return sections.flatMap((section) => MEMBERS_FILTER_SECTION_PARAMS[section]);
}
