import { buildFrontPageBands, type FrontPageBand } from '@/components/page/home/HomeV2/utils/frontPageBands';

// `M3` has media, `p2` has none; the number is the story's place in the sorted list.
const hasMedia = (story: string) => story.startsWith('M');
const build = (stories: string[]) => buildFrontPageBands(stories, hasMedia);

/** The bands as short strings: `lead M1 | p1 p2`, `lead M1 | p1 p2 (flip)`, `row M2 M3 M4`, `list p3 p4`. */
const shape = (bands: FrontPageBand<string>[]) =>
  bands.map((band) => {
    if (band.kind === 'lead') {
      const side = band.side.map((s) => s.item).join(' ');
      return `lead ${band.lead.item}${side ? ` | ${side}` : ''}${band.flip ? ' (flip)' : ''}`;
    }
    return `${band.kind} ${band.items.map((s) => s.item).join(' ')}`;
  });

/** Every story with its position, in the order the page renders them. */
const rendered = (bands: FrontPageBand<string>[]) =>
  bands.flatMap((band) => (band.kind === 'lead' ? [band.lead, ...band.side] : band.items));

describe('buildFrontPageBands', () => {
  it('builds lead + side column, then a row of 3, swapping the lead each band', () => {
    const stories = ['M1', 'M2', 'p1', 'M3', 'M4', 'M5', 'p2', 'M6', 'p3', 'p4', 'M7', 'M8', 'M9'];

    expect(shape(build(stories))).toEqual([
      'lead M1 | p1 p2',
      'row M2 M3 M4',
      'lead M5 | p3 p4 (flip)',
      'row M6 M7 M8',
      'lead M9',
    ]);
  });

  it('keeps the order within each kind, so a story without media sits beside a much newer lead', () => {
    const stories = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'p1', 'p2', 'p3', 'p4'];

    expect(shape(build(stories))).toEqual(['lead M1 | p1 p2', 'row M2 M3 M4', 'lead M5 | p3 p4 (flip)', 'row M6 M7']);
  });

  it('numbers the positions in rendered order, every story once', () => {
    const stories = ['p1', 'M1', 'M2', 'p2', 'M3', 'M4', 'p3', 'M5'];
    const placed = rendered(build(stories));

    expect(placed.map((s) => s.item)).toEqual(['M1', 'p1', 'p2', 'M2', 'M3', 'M4', 'M5', 'p3']);
    expect(placed.map((s) => s.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('ends the way the prototype does: 23 stories, 4 bands, then a row of 2', () => {
    const media = Array.from({ length: 15 }, (_, i) => `M${i + 1}`);
    const plain = Array.from({ length: 8 }, (_, i) => `p${i + 1}`);

    expect(shape(build([...media, ...plain]))).toEqual([
      'lead M1 | p1 p2',
      'row M2 M3 M4',
      'lead M5 | p3 p4 (flip)',
      'row M6 M7 M8',
      'lead M9 | p5 p6',
      'row M10 M11 M12',
      'lead M13 | p7 p8 (flip)',
      'row M14 M15',
    ]);
  });

  describe('fallbacks', () => {
    it('gives the band the 1 story without media there is', () => {
      expect(shape(build(['M1', 'p1', 'M2', 'M3', 'M4']))).toEqual(['lead M1 | p1', 'row M2 M3 M4']);
    });

    it('with no stories without media left, puts the rest in rows of 3, a last 1 as a full-width lead', () => {
      expect(shape(build(['M1', 'p1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9']))).toEqual([
        'lead M1 | p1',
        'row M2 M3 M4',
        'row M5 M6 M7',
        'row M8 M9',
      ]);
      expect(shape(build(['M1', 'M2', 'M3', 'M4']))).toEqual(['row M1 M2 M3', 'lead M4']);
      expect(build(['M1'])).toEqual([{ kind: 'lead', lead: { item: 'M1', position: 0 }, side: [], flip: false }]);
    });

    it('gives 2 media stories left after a band a row of their own, even with side stories left', () => {
      expect(shape(build(['M1', 'M2', 'M3', 'p1', 'p2', 'p3']))).toEqual(['lead M1 | p1 p2', 'row M2 M3', 'list p3']);
    });

    it('lets a single media story left after a band lead the next one', () => {
      expect(shape(build(['M1', 'M2', 'p1', 'p2', 'p3']))).toEqual(['lead M1 | p1 p2', 'lead M2 | p3 (flip)']);
    });

    it('puts the stories without media left over in one list, in their order', () => {
      expect(shape(build(['p1', 'M1', 'p2', 'p3', 'p4', 'p5']))).toEqual(['lead M1 | p1 p2', 'list p3 p4 p5']);
      expect(shape(build(['p1', 'p2', 'p3']))).toEqual(['list p1 p2 p3']);
    });
  });

  it('returns no bands for no stories', () => {
    expect(build([])).toEqual([]);
  });
});
