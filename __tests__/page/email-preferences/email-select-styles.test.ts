import { emailSelectStyles } from '@/components/page/email-preferences/emailSelectStyles';

// The select styles of the email settings page (LAB-3751 design check): the Digest keeps its look; the Event Calendars
// selects get a 52 px "For all calendars", a focus ring and readable row options.
type Fn = (base: Record<string, unknown>, state: Record<string, unknown>) => Record<string, unknown>;
const call = (variant: Parameters<typeof emailSelectStyles>[0], key: string, state: Record<string, unknown> = {}) =>
  (emailSelectStyles(variant) as unknown as Record<string, Fn>)[key]({}, state);

describe('emailSelectStyles', () => {
  it('the Digest (no variant) is as it was: no min height, no focus ring, no option tint', () => {
    expect(call(undefined, 'control', { isFocused: true })).not.toHaveProperty('minHeight');
    expect(call(undefined, 'control', { isFocused: true }).boxShadow).toBe('none !important');
    expect(call(undefined, 'option', { isSelected: true })).toEqual({
      fontSize: '14px',
      fontWeight: 300,
      color: '#455468',
      '&:hover': { background: 'rgba(27, 56, 96, 0.12)' },
    });
  });

  it('"For all calendars" is 52 px high', () => {
    expect(call('all', 'control').minHeight).toBe('52px');
  });

  it('the rows are 40 px high', () => {
    expect(call('row', 'control').minHeight).toBe('40px');
  });

  it.each(['all', 'row'] as const)('%s: a focused control shows the hover ring', (variant) => {
    expect(call(variant, 'control', { isFocused: true })).toMatchObject({
      borderColor: '#5E718D !important',
      boxShadow: '0 0 0 4px rgba(27, 56, 96, 0.12) !important',
    });
    expect(call(variant, 'control', { isFocused: false }).boxShadow).toBe('none !important');
  });

  it('row options: the selected one is readable (no bright blue), the focused one tinted', () => {
    const selected = call('row', 'option', { isSelected: true, isFocused: false });
    expect(selected).toMatchObject({ color: '#455468', fontWeight: 500, background: 'transparent' });
    expect(call('row', 'option', { isSelected: true, isFocused: true }).background).toBe('rgba(27, 77, 255, 0.1)');
  });
});
