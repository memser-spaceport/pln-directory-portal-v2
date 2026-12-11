import { PILL_OWNED_PARAMS } from '../constants';

interface Input {
  params: URLSearchParams;
  isRolesLoading: boolean;
}

/** A deep link with only `roles` among the pill params may be Founders or Researchers: unknown until the role sets load. */
export function isRolePillPending(input: Input): boolean {
  const { params, isRolesLoading } = input;

  const ownedSet = PILL_OWNED_PARAMS.filter((key) => {
    const value = params.get(key);
    return !!value && value !== 'false';
  });

  return isRolesLoading && ownedSet.length === 1 && ownedSet[0] === 'roles';
}
