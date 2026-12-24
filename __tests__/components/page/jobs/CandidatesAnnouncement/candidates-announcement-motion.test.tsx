import '@testing-library/jest-dom';
import React from 'react';
import { render } from '@testing-library/react';

import { CandidatesAnnouncementModal } from '@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncementModal';

let mockReduceMotion: boolean | null = false;
const mockModalProps = jest.fn();

jest.mock('framer-motion', () => ({
  ...jest.requireActual('framer-motion'),
  useReducedMotion: () => mockReduceMotion,
}));

// The real Modal, with a look at the props the announcement hands it.
jest.mock('@/components/common/Modal', () => {
  const actual = jest.requireActual('@/components/common/Modal');
  return {
    ...actual,
    Modal: (props: Record<string, unknown>) => {
      mockModalProps(props);
      return <actual.Modal {...props} />;
    },
  };
});

const lastProps = () => mockModalProps.mock.calls[mockModalProps.mock.calls.length - 1][0];

beforeEach(() => mockModalProps.mockClear());

describe('the Candidates launch modal and motion', () => {
  it('opens and closes at once for a member who prefers reduced motion', () => {
    mockReduceMotion = true;
    render(<CandidatesAnnouncementModal isOpen onClose={() => {}} onShow={() => {}} onBrowse={() => {}} />);
    expect(lastProps().instant).toBe(true);
  });

  it('fades and scales for everyone else', () => {
    mockReduceMotion = false;
    render(<CandidatesAnnouncementModal isOpen onClose={() => {}} onShow={() => {}} onBrowse={() => {}} />);
    expect(lastProps().instant).toBe(false);
  });

  it('treats "no answer yet" (null) as no preference', () => {
    mockReduceMotion = null;
    render(<CandidatesAnnouncementModal isOpen onClose={() => {}} onShow={() => {}} onBrowse={() => {}} />);
    expect(lastProps().instant).toBe(false);
  });
});
