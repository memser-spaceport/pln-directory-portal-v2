import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import FAQsPage from '@/components/page/aligement-assets/faqs/faqs';

const mockHandlers: Record<string, jest.Mock> = {};
jest.mock('@/analytics/alignment-assets.analytics', () => ({
  useAlignmentAssetsAnalytics: () =>
    new Proxy({}, { get: (_target, name: string) => (mockHandlers[name] ??= jest.fn()) }),
}));
jest.mock('@/hooks/useScrollDepthTracking', () => ({ useScrollDepthTracking: jest.fn() }));

describe('FAQ questions', () => {
  it('reports the Portugal tax question under the id that follows the two older tax questions', () => {
    render(<FAQsPage />);
    const taxSection = within(document.getElementById('tax-implications') as HTMLElement);

    fireEvent.click(taxSection.getByRole('button', { name: /Portugal/ }));

    expect(mockHandlers.onFaqsQuestionToggled).toHaveBeenCalledWith(
      'tax-implications',
      'tax-implications-2',
      expect.any(String),
      true,
    );
  });

  it('points every in-page link in an answer at a section of the page', () => {
    render(<FAQsPage />);
    fireEvent.click(screen.getAllByRole('button', { name: /Expand All/ })[0]);

    const targets = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('#'));
    const missing = targets.filter((href) => !document.getElementById(href.slice(1)));

    expect(targets).not.toHaveLength(0);
    expect(missing).toEqual([]);
  });
});
