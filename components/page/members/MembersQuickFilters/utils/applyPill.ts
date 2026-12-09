import { PillParams } from '../types';
import { PILL_OWNED_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  /** The chosen pill's params; empty for All. */
  pillParams: PillParams;
}

/** Clears every pill-owned param and sets the chosen pill's; search and the other rail filters stay. */
export function applyPill(input: Input): URLSearchParams {
  const { params, pillParams } = input;

  const next = new URLSearchParams(params);
  PILL_OWNED_PARAMS.forEach((key) => next.delete(key));
  Object.entries(pillParams).forEach(([key, value]) => next.set(key, value));

  return next;
}
