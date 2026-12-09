import { PillKey } from '../types';

interface RolesResult {
  data?: string[];
  isError: boolean;
}

interface Input {
  founders: RolesResult;
  researchers: RolesResult;
}

/** A role pill whose roles failed to load or match nothing has no set to show, so it and its card go. */
export function getHiddenPills(input: Input): PillKey[] {
  const entries = Object.entries(input) as [PillKey, RolesResult][];

  return entries.filter(([, roles]) => roles.isError || roles.data?.length === 0).map(([key]) => key);
}
