import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ArrowMorph, arrowMorphHost } from '@/components/common/ArrowMorph';

/* LAB-3481: the static chevron on links that leave the page. The styles are read in arrow-morph-styles.test.ts. */
describe('ArrowMorph', () => {
  it('adds a hidden chevron after the label, and the link keeps its name', () => {
    render(
      <a href="https://example.test/jobs" className={arrowMorphHost}>
        See all 24 jobs
        <ArrowMorph />
      </a>,
    );
    const link = screen.getByRole('link', { name: 'See all 24 jobs' });
    const svg = link.querySelector('svg[data-arrow-morph]');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    // One chevron path: no shaft to draw in, so it can't become an arrow.
    expect(svg?.querySelectorAll('path')).toHaveLength(1);
    expect(svg?.querySelector('path')).toHaveAttribute('d', 'M5.5 4.5 9 8l-3.5 3.5');
    expect(link.textContent).toBe('See all 24 jobs');
    expect(link.className).toBe(arrowMorphHost);
  });
});
