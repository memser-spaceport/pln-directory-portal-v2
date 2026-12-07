export const PLAA_AVATAR_COLORS = [
  '#F2792B',
  '#8B5CF6',
  '#13A89E',
  '#048746',
  '#365A83',
  '#D6418B',
  '#159A8A',
  '#334155',
  '#2C4A6D',
  '#E8A53D',
];

export function avatarColorFor(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return PLAA_AVATAR_COLORS[hash % PLAA_AVATAR_COLORS.length];
}
