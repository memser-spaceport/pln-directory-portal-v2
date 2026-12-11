import { PlacedShape, Random } from '../types';
import { ALL_CUBES_TONE, ARCH_INDEX, ART_WIDTH, COLOUR_SETS, CUBE_INDEX, FIGURES } from '../constants';

/** Three shapes, back to front: a medium one far back, the large lead shape cropped on the right, a small one in front. */
export function placeShapes(tone: number, random: Random): PlacedShape[] {
  const cubes = tone % COLOUR_SETS.length === ALL_CUBES_TONE;

  return [
    {
      figure: FIGURES[cubes ? ARCH_INDEX : (tone + 2) % FIGURES.length],
      x: ART_WIDTH * (0.3 + random() * 0.12),
      y: 10 + random() * 30,
      scale: 0.7 + random() * 0.2,
      turn: Math.round(random() * 80 - 40),
      depth: 8,
      far: 2,
    },
    {
      figure: FIGURES[cubes ? CUBE_INDEX : tone % FIGURES.length],
      x: ART_WIDTH * (0.55 + random() * 0.15),
      y: -20 + random() * 25,
      scale: 1.5 + random() * 0.3,
      turn: Math.round(random() * 50 - 25),
      depth: 16,
      far: 0,
    },
    {
      figure: FIGURES[cubes ? CUBE_INDEX : (tone + 4) % FIGURES.length],
      x: ART_WIDTH * (0.84 + random() * 0.06),
      y: 50 + random() * 20,
      scale: 0.42 + random() * 0.12,
      turn: Math.round(random() * 90 - 45),
      depth: 6,
      far: 0,
    },
  ];
}
