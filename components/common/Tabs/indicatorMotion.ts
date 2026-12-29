/**
 * LAB-3481: how a tab row's or a pill switch's indicator slides to the option pressed: 200ms, ease-in-out.
 * `Tabs.module.scss` gives `.indicator` the same values in CSS (base-ui moves it), and `PillSwitch` uses this for its
 * pill (framer-motion moves it), so every tab row and pill switch slides the same way. A test keeps the two equal.
 */
export const TAB_INDICATOR_SLIDE = { duration: 0.2, ease: 'easeInOut' } as const;
