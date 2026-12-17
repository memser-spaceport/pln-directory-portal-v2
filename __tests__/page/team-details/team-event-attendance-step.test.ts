import { hasChanges } from '@/components/page/team-details/TeamEventsSection/components/TeamEventActions/components/WhoIsGoingStep/utils/hasChanges';
import { savedText } from '@/components/page/team-details/TeamEventsSection/components/TeamEventActions/components/WhoIsGoingStep/utils/savedText';

describe('Who is going step text and changes (LAB-3488)', () => {
  it.each([
    [{ added: 2, removed: 0 }, 'Added 2 people to IPFS Camp.'],
    [{ added: 0, removed: 1 }, 'Removed 1 person from IPFS Camp.'],
    [{ added: 2, removed: 1 }, 'Added 2 people and removed 1 person on IPFS Camp.'],
    [{ added: 0, removed: 0 }, "Saved who's going."],
  ])('%o → %s', (counts, text) => {
    expect(savedText({ eventName: 'IPFS Camp', ...counts })).toBe(text);
  });

  it('compares selections as sets', () => {
    expect(hasChanges(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(hasChanges(['a'], ['a', 'b'])).toBe(true);
    expect(hasChanges(['a', 'b'], ['a'])).toBe(true);
    expect(hasChanges(['a'], ['b'])).toBe(true);
  });
});
