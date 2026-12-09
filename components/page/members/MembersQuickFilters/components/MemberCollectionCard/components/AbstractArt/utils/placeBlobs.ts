import { ColourBlob, Random } from '../types';
import { ART_HEIGHT, ART_WIDTH } from '../constants';

export function placeBlobs(colours: string[], random: Random): ColourBlob[] {
  return colours.map((fill, i) => ({
    fill,
    cx: ART_WIDTH * (0.15 + i * 0.35 + (random() - 0.5) * 0.2),
    cy: ART_HEIGHT * (0.2 + random() * 0.6),
    rx: ART_WIDTH * (0.22 + random() * 0.15),
    ry: ART_HEIGHT * (0.6 + random() * 0.5),
  }));
}
