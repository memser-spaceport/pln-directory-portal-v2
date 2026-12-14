import { act, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

/*
 * LAB-3476: inline code in an answer stays inline; only a fenced block is a code block with Copy Code. And "Copied!"
 * keeps to one line, inside the end of the code block header (the narrow agent panel).
 */

jest.mock('react-syntax-highlighter', () => ({
  Prism: ({ children }: { children?: React.ReactNode }) => <pre data-testid="highlighted">{children}</pre>,
}));
jest.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({ a11yDark: {} }));
jest.mock('@/analytics/husky.analytics', () => ({
  useHuskyAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));

import { Markdown } from '@/components/common/Markdown';
import HuskyChatAnswer from '@/components/core/husky/husky-chat-answer';
import CopyText from '@/components/core/copy-text';

const HANDLES = '- GitHub: `pandeyanujk`\n- Twitter: `pandey_anujk`';
const FENCED = 'Run this:\n\n```python\nnpm install\n```';
const RAW_PRE = '<pre>raw <strong>pre</strong> text</pre>';

const renderers: Array<[string, (md: string) => void]> = [
  ['Markdown (agent turn, AI search answer)', (md) => render(<Markdown>{md}</Markdown>)],
  [
    'HuskyChatAnswer (legacy Husky chat)',
    (md) => render(<HuskyChatAnswer mode="chat" answer={md} question="q" sources={[]} />),
  ],
];

describe.each(renderers)('%s', (_name, renderMarkdown) => {
  it('draws inline code inside the sentence, with no code block', () => {
    renderMarkdown(HANDLES);

    const handle = screen.getByText('pandeyanujk');
    expect(handle.tagName).toBe('CODE');
    expect(handle.closest('li')).toHaveTextContent('GitHub: pandeyanujk');
    expect(screen.getByText('pandey_anujk').tagName).toBe('CODE');
    expect(screen.queryByText(/Copy Code/)).not.toBeInTheDocument();
    expect(screen.queryByTestId('highlighted')).not.toBeInTheDocument();
    expect(screen.queryByText('bash')).not.toBeInTheDocument();
  });

  it('draws a fenced block as one code block with Copy Code', () => {
    renderMarkdown(FENCED);

    const blocks = screen.getAllByTestId('highlighted');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toHaveTextContent('npm install');
    expect(screen.getAllByText(/Copy Code/)).toHaveLength(1);
    // The fence's language is the header (markdown-to-jsx passes it as `lang-python`).
    expect(screen.getByText('python')).toBeInTheDocument();
    expect(screen.queryByText('bash')).not.toBeInTheDocument();
    // The block is not nested in a second <pre> (the one markdown-to-jsx draws around a fence).
    expect(blocks[0].parentElement?.closest('pre')).toBeNull();
  });
});

describe('A raw HTML <pre> with markup', () => {
  it('keeps every piece of its text and draws no code block', () => {
    render(<Markdown>{RAW_PRE}</Markdown>);
    expect(document.querySelector('pre')).toHaveTextContent('raw pre text');
    expect(screen.queryByText(/Copy Code/)).not.toBeInTheDocument();
  });
});

describe('Copy Code in a code block', () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: jest.fn().mockResolvedValue(undefined) } });
  });

  it('copies the block text and shows "Copied!" lined up with the end of the header', async () => {
    render(<Markdown>{FENCED}</Markdown>);

    await act(async () => {
      fireEvent.click(screen.getByText(/Copy Code/));
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('npm install');
    const copied = screen.getByText('Copied!');
    expect(copied).toHaveClass('cn__copied--end');
  });
});

describe('CopyText "Copied!"', () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: jest.fn().mockResolvedValue(undefined) } });
  });

  it('starts at the start edge by default (answer actions keep their place)', async () => {
    render(
      <CopyText textToCopy="x">
        <span>Copy</span>
      </CopyText>,
    );
    await act(async () => {
      fireEvent.click(screen.getByText('Copy'));
    });
    expect(screen.getByText('Copied!')).toHaveClass('cn__copied--start');
  });

  it('never wraps: its style sets white-space nowrap', async () => {
    const { container } = render(
      <CopyText textToCopy="x" align="end">
        <span>Copy</span>
      </CopyText>,
    );
    await act(async () => {
      fireEvent.click(within(container).getByText('Copy'));
    });
    const css = Array.from(document.querySelectorAll('style'))
      .map((el) => el.textContent ?? '')
      .join('\n');
    expect(css).toMatch(/\.cn__copied(\.jsx-[0-9a-f]+)?\{[^}]*white-space:\s*nowrap/);
  });
});
