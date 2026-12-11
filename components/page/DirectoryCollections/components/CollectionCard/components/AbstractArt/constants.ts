import { Figure } from './types';

export const ART_WIDTH = 600;
export const ART_HEIGHT = 120;

/** The covers' shadow navy: shape sides, drop shadows and the hue mix below. */
export const SHADOW_NAVY = '#001a66';

/*
 * Brand hues mixed with SHADOW_NAVY (blues 8%, teal and sky 15%) so the covers share one brightness range:
 *   #005bea → #0056e0   #1b4dff → #1949f3   #427dff → #3d75f3   #45d8ff → #3bbce8   #44d5bb → #3ab9ae
 */
const DEEP = '#0056e0';
const BLUE = '#1949f3';
const PL_BLUE = '#3d75f3';
const SKY = '#3bbce8';
const TEAL = '#3ab9ae';

export const COLOUR_SETS: [string, string, string][] = [
  [DEEP, BLUE, PL_BLUE],
  [TEAL, SKY, TEAL],
  [SKY, PL_BLUE, SKY],
  [BLUE, TEAL, PL_BLUE],
  [PL_BLUE, SKY, DEEP],
];

/** Each shape is drawn in a 100×100 box. */
export const FIGURES: Figure[] = [
  { d: 'M0,100 L0,50 A50,50 0 0 1 100,50 L100,100 L68,100 L68,50 A18,18 0 0 0 32,50 L32,100 Z' },
  { d: 'M50,0 A50,50 0 1 1 49.99,0 Z M50,27 A23,23 0 1 0 50.01,27 Z', evenOdd: true },
  {
    d: 'M0,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M0,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M26,26 L26,74 L74,74 L74,26 Z',
  },
  { d: 'M0,100 A100,100 0 0 1 100,0 L100,38 A62,62 0 0 0 38,100 Z' },
  { d: '', cube: true },
  { d: 'M50,8 A42,42 0 1 1 49.99,8 Z' },
];

export const ARCH_INDEX = 0;
export const CUBE_INDEX = FIGURES.findIndex((figure) => figure.cube);

/** The cube's isometric faces in its 100×100 box. */
export const CUBE_FACES = {
  top: '50,4 96,28 50,52 4,28',
  left: '4,28 50,52 50,100 4,76',
  right: '50,52 96,28 96,76 50,100',
};

/** The tone whose cover shows cubes over an arch instead of three different shapes. */
export const ALL_CUBES_TONE = 0;
