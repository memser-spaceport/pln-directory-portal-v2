import { Children, isValidElement, type ReactNode } from 'react';

import HuskyCodeBlock from '../husky-code-block';

interface CodeProps {
  className?: string;
  children?: ReactNode;
}

const textOf = (node: ReactNode) =>
  Children.toArray(node)
    .filter((part): part is string | number => typeof part === 'string' || typeof part === 'number')
    .join('');

/**
 * A fenced (or indented) code block in an answer: markdown-to-jsx draws it as `<pre><code class="lang-x">`, so the
 * `pre` override gets the `code` element and draws one `HuskyCodeBlock` (header, Copy Code) with its text (LAB-3476).
 */
export function HuskyFencedCode({ children }: { children?: ReactNode }) {
  const code = isValidElement<CodeProps>(children) ? children.props : undefined;
  return <HuskyCodeBlock className={code?.className}>{textOf(code ? code.children : children)}</HuskyCodeBlock>;
}
