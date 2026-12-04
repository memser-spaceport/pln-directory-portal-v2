'use client';

import clsx from 'clsx';
import { createContext, useContext, type ReactNode } from 'react';

import s from './AiSearchIcon.module.scss';

interface AiSearchIconProps {
  size?: number;
  className?: string;
}

/**
 * Lets one prototype swap the AI mark for its own everywhere under it — the header's AI badge, the search
 * popover's "Ask AI agent chat" rows — without threading a prop through each shared component. The agent
 * entry provides its AgentMark (2026-12-01). Unset, every AiSearchIcon renders the AI search glyph as before.
 */
export const AiMarkOverride = createContext<((props: AiSearchIconProps) => ReactNode) | null>(null);

export function AiSearchIcon({ size = 20, className }: AiSearchIconProps) {
  const override = useContext(AiMarkOverride);
  if (override) return <>{override({ size, className })}</>;
  return <span aria-hidden="true" className={clsx(s.icon, className)} style={{ width: size, height: size }} />;
}
