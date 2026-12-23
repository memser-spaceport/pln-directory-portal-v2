import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { useAnnouncement } from '@/components/page/jobs/CandidatesAnnouncement/useAnnouncement';

/** LAB-3747: due two announcements, a person gets one per page load. The other one is for the next visit. */

const open = () => screen.queryAllByRole('heading').map((heading) => heading.textContent);

function Gate({ titleId, canShow }: { titleId: string; canShow: boolean }) {
  const { isOpen, markSeen } = useAnnouncement({ titleId, uid: 'm1', canShow, dismiss: jest.fn() });
  return isOpen ? (
    <div role="dialog">
      <h2 id={titleId}>{titleId}</h2>
      <button onClick={markSeen}>close</button>
    </div>
  ) : null;
}

const tree = (one: boolean, two: boolean) => (
  <>
    <Gate titleId="one" canShow={one} />
    <Gate titleId="two" canShow={two} />
  </>
);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 10)));

it('opens one of two, and keeps the other for the next visit', async () => {
  const view = render(tree(true, true));
  await settle();
  expect(open()).toEqual(['one']);

  view.rerender(tree(false, true));
  await settle();
  expect(open()).toEqual([]);

  // The first one stepped aside, for example for a link that opens a dialog: it comes back.
  view.rerender(tree(true, true));
  await settle();
  expect(open()).toEqual(['one']);
});
