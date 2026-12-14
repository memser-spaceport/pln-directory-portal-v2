import { Children, isValidElement, type ReactNode } from 'react';

import HuskyCodeBlock from '../husky-code-block';
import { HuskyInlineCode } from '../HuskyInlineCode/HuskyInlineCode';

interface CodeProps {
  className?: string;
  children?: ReactNode;
}

const isText = (part: ReactNode): part is string | number => typeof part === 'string' || typeof part === 'number';

/**
 * A fenced (or indented) code block in an answer: markdown-to-jsx draws it as `<pre><code class="lang-x">`, so the
 * `pre` override gets the `code` element (already the `code` override, `HuskyInlineCode`) and draws one `HuskyCodeBlock` (header, Copy Code) with its text (LAB-3476).
 * A raw HTML `<pre>` whose content is not plain text in one `code` element (e.g. `<pre>a **b** c</pre>`) stays a
 * plain `<pre>`, so none of its text is dropped.
 */
export function HuskyFencedCode({ children }: { children?: ReactNode }) {
  const code =
    isValidElement<CodeProps>(children) && (children.type === 'code' || children.type === HuskyInlineCode)
      ? children.props
      : undefined;
  const parts = Children.toArray(code ? code.children : children);
  if (!parts.every(isText)) return <pre>{children}</pre>;
  return <HuskyCodeBlock className={code?.className}>{parts.join('')}</HuskyCodeBlock>;
}
