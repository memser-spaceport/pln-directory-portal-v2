import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ArrowMorph, arrowMorphHost } from '@/components/common/ArrowMorph';

/* LAB-3481: the chevron morph on links that leave the page. The styles are read in arrow-morph-styles.test.ts. */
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
    expect(svg?.querySelectorAll('path')).toHaveLength(2);
    expect(link.textContent).toBe('See all 24 jobs');
    expect(link.className).toBe(arrowMorphHost);
  });
});
