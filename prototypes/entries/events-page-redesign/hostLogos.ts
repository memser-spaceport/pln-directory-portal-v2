import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

/**
 * Real logos for the mock hosts (2026-12-08, "add real company logos here").
 *  - Filecoin Foundation and IPFS Foundation: the projects' colour marks the directory already ships
 *    (public/icons/technology), legible at 16px on a light tile. The foundations' own files are
 *    white wordmarks that vanish that small.
 *  - Protocol Labs, PL Venture (PLVS) and DeSci Labs: the directory's 128px team logos (as
 *    explore-pl-network/islands.ts uses them). They are white marks drawn for the dark map, so they
 *    sit on the inverted tile (`dark`).
 *  - PL Neurotech has no logo on file and keeps the generated mark.
 */
const BLOB = 'https://xmwhmjwf0rjrrlhw.public.blob.vercel-storage.com';

const HOST_LOGOS: Record<string, { src: string; dark?: boolean }> = {
  'Protocol Labs': { src: `${BLOB}/pl-1-128x128.webp`, dark: true },
  'PL Venture': { src: `${BLOB}/plvs-1-128x128.webp`, dark: true },
  'DeSci Labs': { src: `${BLOB}/desciLabs-1-128x128.webp`, dark: true },
  'Filecoin Foundation': { src: '/icons/technology/filecoin.svg' },
  'IPFS Foundation': { src: '/icons/technology/ipfs.svg' },
};

export const hostLogo = (name: string) => HOST_LOGOS[name]?.src ?? getDefaultAvatar(name);

/** A white mark that needs the inverted tile behind it. */
export const hasRealLogo = (name: string) => !!HOST_LOGOS[name]?.dark;

/** The host has a real logo on file (not the generated mark). */
export const hasLogoFile = (name: string) => !!HOST_LOGOS[name];
