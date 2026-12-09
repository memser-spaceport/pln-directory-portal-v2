export interface Figure {
  d: string;
  evenOdd?: boolean;
  cube?: boolean;
}

export interface PlacedShape {
  figure: Figure;
  x: number;
  y: number;
  scale: number;
  turn: number;
  /** How many stacked copies draw the shape's side. */
  depth: number;
  /** 0 is in focus; higher is further back (dimmer, softer). */
  far: number;
}

export interface ColourBlob {
  fill: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export type Random = () => number;
