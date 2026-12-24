import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';

import { ContactSupport } from '@/components/ContactSupport/ContactSupport';
import { useContactSupportStore } from '@/services/contact-support/store';

/*
 * LAB-3673: with reduced motion on, Help > Contact support shows at once (no fade, no scale) and goes at once. Read
 * from the real Modal: framer writes the starting frame inline, so a fade-in starts at opacity 0.
 */

let mockReduceMotion = false;
jest.mock('framer-motion', () => ({
  ...jest.requireActual('framer-motion'),
  useReducedMotion: () => mockReduceMotion,
}));

jest.mock('@/analytics/common.analytics', () => ({
  useCommonAnalytics: () => ({ onContactSupportTopicPillSelected: jest.fn(), onContactSupportSubmitted: jest.fn() }),
}));
jest.mock('@/components/ContactSupport/hooks/useContactSupport', () => ({
  useContactSupport: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/components/form/FormEditor', () => ({ FormEditor: () => <textarea aria-label="support-message" /> }));

const overlay = () => document.querySelector<HTMLElement>('[data-modal]');
const panel = () => overlay()?.firstElementChild as HTMLElement | null;

describe('ContactSupport under reduced motion', () => {
  beforeEach(() => {
    useContactSupportStore.getState().actions.openModal();
  });

  afterEach(() => {
    act(() => useContactSupportStore.getState().actions.closeModal());
    mockReduceMotion = false;
  });

  it('fades and scales in with reduced motion off, as before', () => {
    render(<ContactSupport />);
    expect(overlay()).toHaveStyle({ opacity: '0' });
    expect(panel()?.style.transform).toContain('scale(0.95)');
  });

  it('shows at once with reduced motion on', () => {
    mockReduceMotion = true;
    render(<ContactSupport />);
    expect(overlay()).toHaveStyle({ opacity: '1' });
    expect(panel()?.style.opacity).toBe('1');
    expect(panel()?.style.transform ?? '').not.toContain('scale');
  });
});
