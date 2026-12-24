/** cuid v1: `c`, the creation time in ms as 8 base36 characters, then 16 more (counter, fingerprint, random). */
const CUID_V1 = /^c([0-9a-z]{8})[0-9a-z]{16}$/;

/** When the record with this uid was created, or null when the uid is not a cuid v1 or names a time still to come. */
export function cuidCreatedAt(uid: string): Date | null {
  const match = CUID_V1.exec(uid);
  if (!match) return null;
  const time = parseInt(match[1], 36);
  return time <= Date.now() ? new Date(time) : null;
}
