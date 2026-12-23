import type { StylesConfig } from 'react-select';

/**
 * The react-select look of the email settings page: the Digest's "Email me a digest" select (moved here unchanged),
 * shared with the Event Calendars frequency selects (LAB-3751). `compact` is the per-calendar rows' 40 px control.
 */
export function emailSelectStyles(compact = false): StylesConfig {
  const styles: StylesConfig = {
    container: (base) => ({
      ...base,
      width: '100%',
    }),
    control: (baseStyles) => ({
      ...baseStyles,
      alignItems: 'center',
      gap: '8px',
      alignSelf: 'stretch',
      borderRadius: '8px',
      border: '1px solid rgba(203, 213, 225, 0.50)',
      background: '#fff',
      outline: 'none',
      minWidth: '140px',
      width: '100%',
      borderColor: 'rgba(203, 213, 225, 0.50) !important',
      position: 'relative',
      fontSize: '16px',
      color: '#455468',
      boxShadow: 'none !important',
      '&:hover': {
        border: '1px solid #5E718D',
        boxShadow: '0 0 0 4px rgba(27, 56, 96, 0.12) !important',
        borderColor: '#5E718D !important',
      },
      '&:focus-visible, &:focus': {
        borderColor: '#5E718D !important',
        boxShadow: '0 0 0 4px rgba(27, 56, 96, 0.12) !important',
      },
    }),
    input: (baseStyles) => ({
      ...baseStyles,
      height: '42px',
      padding: 0,
      fontSize: 16,
      // background: 'tomato',
    }),
    option: (baseStyles) => ({
      ...baseStyles,
      fontSize: '14px',
      fontWeight: 300,
      color: '#455468',
      '&:hover': {
        background: 'rgba(27, 56, 96, 0.12)',
      },
    }),
    menuList: (base) => ({
      ...base,
      width: '100%',
    }),
    menu: (baseStyles) => ({
      ...baseStyles,
      outline: 'none',
      zIndex: 3,
      display: 'flex',
      padding: '8px',
      flexDirection: 'column',
      alignItems: 'flex-start',
    }),
    placeholder: (baseStyles) => ({
      ...baseStyles,
      color: '#CBD5E1',
    }),
    indicatorSeparator: (base) => ({
      display: 'none',
    }),
  };
  if (!compact) return styles;
  return {
    ...styles,
    control: (base, props) => ({ ...styles.control!(base, props), minHeight: '40px', fontSize: '14px' }),
    input: (base, props) => ({ ...styles.input!(base, props), height: '30px', fontSize: 14 }),
  };
}
