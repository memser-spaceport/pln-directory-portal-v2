import '@testing-library/jest-dom';
import { fireEvent, render, within } from '@testing-library/react';
import FAQsPage from '@/components/page/aligement-assets/faqs/faqs';

const mockHandlers: Record<string, jest.Mock> = {};
jest.mock('@/analytics/alignment-assets.analytics', () => ({
  useAlignmentAssetsAnalytics: () =>
    new Proxy({}, { get: (_target, name: string) => (mockHandlers[name] ??= jest.fn()) }),
}));
jest.mock('@/hooks/useScrollDepthTracking', () => ({ useScrollDepthTracking: jest.fn() }));

const SECTIONS = [
  'The short version',
  'What is PLAA',
  'Tax',
  'What are the tax consequences of receiving PLAA?',
  'What are the tax consequences of redeeming PLAA in an Auction?',
  'Would capital gains rates apply to PLAA?',
  'Any particularities if I benefit from RNH or IFICI?',
  'Is income from PLAA subject to Social Security Contributions?',
  'What you should do',
  'Important disclaimer',
];

function taxQuestions() {
  render(<FAQsPage />);
  return within(document.getElementById('tax-implications') as HTMLElement).getAllByRole('button', { name: /\?/ });
}

function openPortugal() {
  const button = taxQuestions().find((question) => /PLAA - Portugal\?/.test(question.textContent ?? ''));
  fireEvent.click(button as HTMLElement);
  return (button as HTMLElement).parentElement as HTMLElement;
}

describe('the Portugal tax explainer in the FAQ', () => {
  it('is the last question under Tax Implications, after the two that were already there', () => {
    const questions = taxQuestions().map((question) => question.textContent);

    expect(questions).toEqual([
      'What are the tax implications of collecting points?',
      'What are the tax implications of receiving PLAA?',
      'What are the tax implications of PLAA - Portugal?',
    ]);
  });

  it('stays closed until it is opened', () => {
    const [, , portugal] = taxQuestions();
    const item = portugal.parentElement as HTMLElement;

    expect(within(item).queryByText('The short version')).not.toBeInTheDocument();

    fireEvent.click(portugal);

    expect(within(item).getByText('The short version')).toBeInTheDocument();
  });

  it('gives every section of the explainer, in the order the explainer has them', () => {
    const answer = within(openPortugal());

    const headings = SECTIONS.map((section) => answer.getByText(section, { selector: 'strong' }));

    headings.slice(1).forEach((heading, index) => {
      expect(headings[index].compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  it('numbers the three things a holder should do', () => {
    const list = within(openPortugal()).getByRole('list');
    const steps = within(list).getAllByRole('listitem');

    expect(list.tagName).toBe('OL');
    expect(steps.map((step) => step.textContent)).toEqual([
      'Plan for ordinary income tax on any auction proceeds you receive.',
      'Keep records of your auction payouts (like you would any other income).',
      'Talk to your own tax advisor, especially if your tax or social security situation is complex (e.g. RNH or IFICI status, or if you simultaneously earn employment income and income as an independent contractor).',
    ]);
  });

  it('links to the contact section of this page', () => {
    const link = within(openPortugal()).getByRole('link', { name: 'PLAA FAQ' });

    expect(link).toHaveAttribute('href', '#contact-support');
  });

  it('ends with the disclaimer', () => {
    const text = openPortugal().textContent ?? '';

    expect(text).toContain('is not legal, tax, or investment advice');
    expect(text.trim().endsWith('before making any decisions or filings related to PLAA.')).toBe(true);
  });
});
