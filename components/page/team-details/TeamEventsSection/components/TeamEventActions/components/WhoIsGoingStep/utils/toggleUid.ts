export function toggleUid(uids: readonly string[], uid: string): string[] {
  return uids.includes(uid) ? uids.filter((id) => id !== uid) : [...uids, uid];
}
