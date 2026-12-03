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
  beforeEach(() => Object.values(mockHandlers).forEach((fn) => fn.mockClear()));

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

  it.each([
    [/What is Reserve PLAA/, 'right-issuance-and-token-settlements-3'],
    [/How does Reserve PLAA affect NAV/, 'right-issuance-and-token-settlements-4'],
  ])('reports the Reserve PLAA question %s under %s, after the three older issuance questions', (name, id) => {
    render(<FAQsPage />);
    const issuanceSection = within(document.getElementById('right-issuance-and-token-settlements') as HTMLElement);

    fireEvent.click(issuanceSection.getByRole('button', { name }));

    expect(mockHandlers.onFaqsQuestionToggled).toHaveBeenCalledWith(
      'right-issuance-and-token-settlements',
      id,
      expect.any(String),
      true,
    );
  });

  it('links the Reserve PLAA NAV answer to the Portfolio and Holdings page', () => {
    render(<FAQsPage />);
    const issuanceSection = within(document.getElementById('right-issuance-and-token-settlements') as HTMLElement);

    fireEvent.click(issuanceSection.getByRole('button', { name: /How does Reserve PLAA affect NAV/ }));

    expect(issuanceSection.getByRole('link', { name: 'Portfolio and Holdings' })).toHaveAttribute(
      'href',
      '/alignment-asset/portfolio-holdings',
    );
  });

  it('mentions the PLAA FAQ in the Portugal answer without linking to the contact section', () => {
    render(<FAQsPage />);
    const taxSection = within(document.getElementById('tax-implications') as HTMLElement);

    fireEvent.click(taxSection.getByRole('button', { name: /Portugal/ }));

    expect(taxSection.getByText(/see our PLAA FAQ/)).toBeInTheDocument();
    expect(taxSection.queryByRole('link', { name: 'PLAA FAQ' })).not.toBeInTheDocument();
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
