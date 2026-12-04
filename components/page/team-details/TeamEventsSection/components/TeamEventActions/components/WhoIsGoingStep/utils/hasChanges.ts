export function hasChanges(before: readonly string[], after: readonly string[]): boolean {
  const was = new Set(before);
  const now = new Set(after);
  return was.size !== now.size || after.some((uid) => !was.has(uid));
}
