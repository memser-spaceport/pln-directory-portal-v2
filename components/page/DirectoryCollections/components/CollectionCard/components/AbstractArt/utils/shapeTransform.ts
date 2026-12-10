import { PlacedShape } from '../types';

/** The SVG transform of a shape copy pushed `offset` steps back along its depth (down and to the right). */
export function shapeTransform(shape: PlacedShape, offset: number): string {
  const pivot = 50 * shape.scale;

  return `translate(${shape.x + offset * 0.9} ${shape.y + offset * 1.1}) rotate(${shape.turn} ${pivot} ${pivot}) scale(${shape.scale})`;
}
