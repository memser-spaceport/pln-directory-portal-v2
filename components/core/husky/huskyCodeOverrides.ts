import { HuskyFencedCode } from './HuskyFencedCode/HuskyFencedCode';
import { HuskyInlineCode } from './HuskyInlineCode/HuskyInlineCode';

/**
 * The markdown-to-jsx overrides for code in an answer (LAB-3476): inline code stays inline, a fenced block is a code
 * block with Copy Code. Every answer renderer (`Markdown`, `HuskyChatAnswer`) uses these, so none maps `code` alone.
 */
export const huskyCodeOverrides = {
  code: { component: HuskyInlineCode },
  pre: { component: HuskyFencedCode },
};
