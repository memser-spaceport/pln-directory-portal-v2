import { PillParams } from '../types';

interface Input {
  params: URLSearchParams;
  /** The chosen pill's params; empty for All. */
  pillParams: PillParams;
  ownedParams: readonly string[];
}

/** Clears every pill-owned param and sets the chosen pill's; search and the other rail filters stay. */
export function applyPill(input: Input): URLSearchParams {
  const { params, pillParams, ownedParams } = input;

  const next = new URLSearchParams(params);
  ownedParams.forEach((key) => next.delete(key));
  Object.entries(pillParams).forEach(([key, value]) => next.set(key, value));

  return next;
}
