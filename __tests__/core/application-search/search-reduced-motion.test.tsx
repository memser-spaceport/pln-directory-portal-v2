import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

/*
 * LAB-3673: the search dialog's sections and its loading animation under reduced motion. framer is replaced by plain
 * elements that carry their motion props in `data-motion`; the Lottie player shows whether it plays.
 */

let mockReduceMotion = false;
jest.mock('framer-motion', () => {
  const React = jest.requireActual('react');
  const cache: Record<string, unknown> = {};
  const motion = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        (cache[tag] ??= React.forwardRef(function MockMotion(
          { initial, animate, exit, transition, variants, ...rest }: Record<string, unknown>,
          ref: React.Ref<HTMLElement>,
        ) {
          return React.createElement(tag, {
            ...rest,
            ref,
            'data-motion': JSON.stringify({ initial, animate, exit, transition, variants }),
          });
        })),
    },
  );
  return {
    motion,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
    useReducedMotion: () => mockReduceMotion,
  };
});

jest.mock('lottie-react', () => ({
  __esModule: true,
  default: ({ autoplay, loop }: { autoplay?: boolean; loop?: boolean }) => (
    <div data-testid="lottie" data-autoplay={String(autoplay ?? true)} data-loop={String(loop ?? true)} />
  ),
}));

import { CollapsibleSection } from '@/components/core/application-search/components/CollapsableSection';
import { ContentLoader } from '@/components/core/application-search/components/ContentLoader';

const motionOf = (el: Element | null) => JSON.parse(el?.getAttribute('data-motion') ?? '{}');

const renderSection = () => {
  render(
    <CollapsibleSection title="Members (2)" initialOpen={false}>
      <p>Ada</p>
    </CollapsibleSection>,
  );
  fireEvent.click(screen.getByRole('button', { name: /Members \(2\)/ }));
  const chevron = screen.getByAltText('Toggle').parentElement;
  const panel = screen.getByText('Ada').parentElement;
  return { chevron, panel };
};

afterEach(() => {
  mockReduceMotion = false;
});

describe('the search section', () => {
  it('turns its chevron over 200ms and opens over 300ms with reduced motion off, as before', () => {
    const { chevron, panel } = renderSection();
    expect(motionOf(chevron)).toMatchObject({ animate: { rotate: 180 }, transition: { duration: 0.2 } });
    expect(motionOf(panel)).toMatchObject({ transition: { duration: 0.3, ease: 'easeInOut' } });
  });

  it('turns its chevron and opens and closes at once with reduced motion on', () => {
    mockReduceMotion = true;
    const { chevron, panel } = renderSection();
    expect(motionOf(chevron)).toMatchObject({ animate: { rotate: 180 }, transition: { duration: 0 } });
    expect(motionOf(panel).transition).toEqual({ duration: 0 });
  });
});

describe('the search loading animation', () => {
  it('plays with reduced motion off, as before', async () => {
    render(<ContentLoader />);
    expect(await screen.findByTestId('lottie')).toHaveAttribute('data-autoplay', 'true');
  });

  it('stands still with reduced motion on', async () => {
    mockReduceMotion = true;
    render(<ContentLoader />);
    expect(await screen.findByTestId('lottie')).toHaveAttribute('data-autoplay', 'false');
  });
});
