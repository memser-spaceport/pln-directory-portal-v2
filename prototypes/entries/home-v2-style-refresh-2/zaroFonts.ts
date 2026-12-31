import { Host_Grotesk, JetBrains_Mono } from 'next/font/google';

/*
 * The reference's type: Zaro sets Saans (commercial) over Host Grotesk, the free half of that stack, so
 * it carries the page. JetBrains Mono is only for what really is code: repository names.
 */
// No preload: Next would add it to production pages that share packed CSS with this prototype (LAB-3835).
export const grotesk = Host_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--z-sans',
  preload: false,
});
export const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--z-mono',
  preload: false,
});
