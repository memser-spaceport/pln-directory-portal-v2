'use client';

import { createContext, useContext } from 'react';

/**
 * Whether the drawer shows the generated cover for an event with no picture (LAB-3540 section 4). Only the All Events
 * page and its embed turn it on. Home, the digest and member pages share the drawer and keep no thumbnail.
 */
const DrawerCover = createContext(false);

export const DrawerCoverProvider = DrawerCover.Provider;

export const useDrawerCover = () => useContext(DrawerCover);
