'use client';

/**
 * Reuse map
 * - Page shell: production `app/settings/email/page.module.css` (privacy / __main / __aside / __content).
 * - Settings menu: `../email-preferences/SettingsMenuMock` (copy of production `SettingsMenu`, static).
 * - Sections: production `EmailPreferencesForm` order and classes — Digest (`ForumDigest.module.scss`),
 *   Newsletter and Demo Day Updates (`Newsletter.module.scss`), Investor Communications.
 * - New card: production `SuggestedCandidatesEmail` (header + bordered toggle row), by class, in the slot
 *   production renders that card (after Demo Day Updates). Experimental mark: `@/components/ui/Tag`.
 * - Data hooks, analytics and the settings router are dropped for local state.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { clsx } from 'clsx';
import { Switch } from '@base-ui-components/react/switch';
import { Field } from '@base-ui-components/react/field';

import { Tag } from '@/components/ui/Tag';
import { toast } from '@/components/core/ToastContainer';
import shellCss from '@/app/settings/email/page.module.css';
import formCss from '@/components/page/email-preferences/components/EmailPreferencesForm/EmailPreferencesForm.module.scss';
import digestCss from '@/components/page/email-preferences/components/ForumDigest/ForumDigest.module.scss';
import toggleCss from '@/components/page/email-preferences/components/Newsletter/Newsletter.module.scss';
import prefs from '@/components/page/email-preferences/components/SuggestedCandidatesEmail/SuggestedCandidatesEmail.module.scss';

import { SettingsMenuMock } from '../email-preferences/SettingsMenuMock';
import { DIGEST_OPTIONS, mockPreferences, type DigestOption } from './mocks';
import s from './ActivationEmailsUnsubscribePrototype.module.scss';

// react-select is client-only, as production's ForumDigest loads it.
const Select = dynamic(() => import('react-select'), {
  ssr: false,
  loading: () => <div style={{ width: '100%', height: 50 }} />,
});

// Production ForumDigest's inline react-select styling, copied.
const selectStyles = {
  container: (base: any) => ({ ...base, width: '100%' }),
  control: (base: any) => ({
    ...base,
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
    position: 'relative' as const,
    fontSize: '16px',
    color: '#455468',
    boxShadow: 'none !important',
    '&:hover': {
      border: '1px solid #5E718D',
      boxShadow: '0 0 0 4px rgba(27, 56, 96, 0.12) !important',
      borderColor: '#5E718D !important',
    },
  }),
  input: (base: any) => ({ ...base, height: '42px', padding: 0, fontSize: 16 }),
  option: (base: any) => ({ ...base, fontSize: '14px', fontWeight: 300, color: '#455468' }),
  menu: (base: any) => ({
    ...base,
    outline: 'none',
    zIndex: 3,
    display: 'flex',
    padding: '8px',
    flexDirection: 'column' as const,
    alignItems: 'flex-start',
  }),
  menuList: (base: any) => ({ ...base, width: '100%' }),
  placeholder: (base: any) => ({ ...base, color: '#CBD5E1' }),
  indicatorSeparator: () => ({ display: 'none' }),
};

const selectComponents = {
  Option: (props: any) => {
    const d = props.data as DigestOption;
    return (
      <div onClick={() => props.selectOption(d)} className={digestCss.option}>
        <div className={digestCss.optionLabel}>{d.label}</div>
        <div className={digestCss.optionDesc}>{d.description}</div>
      </div>
    );
  },
};

const noopSubscribe = () => () => {};

/**
 * The confirmation: the house success toast. One id, so arriving and then flipping the switch off again
 * never stacks two copies of the same sentence. Production's settings switches only toast errors; this is
 * the one success toast, because here the change was made by a link in an email, not by a press on this page.
 */
const UNSUBSCRIBED_TOAST_ID = 'suggested-actions-unsubscribed';
function toastUnsubscribed() {
  toast.success('Unsubscribed from suggested actions.', { toastId: UNSUBSCRIBED_TOAST_ID });
}

/**
 * Fires once the root layout's ToastContainer is mounted. It is a dynamic() import, so on a cold load it
 * arrives after this page's first effects, and react-toastify drops a toast emitted into no container.
 * Probes `.Toastify` (present from mount), not `__toast-container` (only once a toast exists). Same probe as
 * the app-update-toast entry.
 */
function whenContainerReady(fire: () => void) {
  let cancelled = false;
  let timer = 0;
  const tick = () => {
    if (cancelled) return;
    if (document.querySelector('.Toastify')) {
      fire();
      return;
    }
    timer = window.setTimeout(tick, 80);
  };
  tick();
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}

/** One bordered toggle row (label, switch, description): production's shape. */
function ToggleRow({
  css,
  label,
  desc,
  checked,
  onChange,
}: {
  css: Record<string, string>;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className={css.toggleSection}>
      <label className={clsx(css.Label, css.toggle)}>
        {label}
        <Switch.Root className={css.Switch} checked={checked} onCheckedChange={onChange}>
          <Switch.Thumb className={css.Thumb}>
            <div className={css.dot} />
          </Switch.Thumb>
        </Switch.Root>
      </label>
      <div className={css.desc}>{desc}</div>
    </div>
  );
}

/**
 * Settings › Email Preferences with one new card: Suggested Actions (experimental), the switch for the
 * activation emails (see the `activation-emails` entry). The email's Unsubscribe opens this page with the
 * switch already off, which is the state it starts in here.
 */
export default function ActivationEmailsUnsubscribePrototype() {
  // react-select and the base-ui Switch are client-only; gate so SSR matches the first render.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const [digest, setDigest] = useState<DigestOption>(mockPreferences.digest);
  const [forum, setForum] = useState(mockPreferences.forumActivity);
  const [news, setNews] = useState(mockPreferences.networkNews);
  const [newsletter, setNewsletter] = useState(mockPreferences.newsletter);
  const [demoDay, setDemoDay] = useState(mockPreferences.demoDay);
  const [suggested, setSuggested] = useState(mockPreferences.suggestedActions);
  const [investor, setInvestor] = useState(mockPreferences.showInvestorProfile);

  // The email's Unsubscribe lands here (production: /settings/email#suggested-actions), so the page opens
  // on the card it changed rather than on the Digest at the top.
  const suggestedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mounted) suggestedRef.current?.scrollIntoView({ block: 'center' });
  }, [mounted]);

  // Arriving from the email's Unsubscribe: the switch is already off, so confirm it.
  useEffect(() => {
    if (!mounted || mockPreferences.suggestedActions) return;
    return whenContainerReady(toastUnsubscribed);
  }, [mounted]);

  // Turning it off here confirms the same way; turning it back on needs no toast, the switch says it.
  const onSuggestedChange = (on: boolean) => {
    setSuggested(on);
    if (!on) toastUnsubscribed();
  };

  if (!mounted) return <div className={shellCss.privacy} />;

  return (
    <div className={shellCss.privacy}>
      <div className={shellCss.privacy__main}>
        <aside className={shellCss.privacy__main__aside}>
          <SettingsMenuMock activeItem="email preferences" />
        </aside>
        <div className={shellCss.privacy__main__content}>
          <div className={formCss.root}>
            <h5 className={formCss.title}>Email Preferences</h5>

            <div className={digestCss.root}>
              <div className={digestCss.header}>Digest</div>
              <div className={digestCss.content}>
                <Field.Root className={digestCss.field}>
                  <Field.Label className={digestCss.label}>Email me a digest:</Field.Label>
                  <Select
                    instanceId="digest-frequency"
                    menuPlacement="auto"
                    options={DIGEST_OPTIONS}
                    value={digest}
                    onChange={(v) => setDigest(v as DigestOption)}
                    styles={selectStyles}
                    components={selectComponents}
                  />
                </Field.Root>
                {digest.value !== 'no_digest' && (
                  <>
                    <ToggleRow
                      css={digestCss}
                      label="Forum activity"
                      desc="Discussions, replies, and trending posts from the forum."
                      checked={forum}
                      onChange={setForum}
                    />
                    <ToggleRow
                      css={digestCss}
                      label="Network news"
                      desc="Funding, launches, partnerships, and milestones from teams across the network."
                      checked={news}
                      onChange={setNews}
                    />
                  </>
                )}
              </div>
            </div>

            <div className={toggleCss.root}>
              <div className={toggleCss.header}>Newsletter</div>
              <div className={toggleCss.content}>
                <ToggleRow
                  css={toggleCss}
                  label="Subscribe to PL Newsletter"
                  desc="Get newsletter straight to your inbox"
                  checked={newsletter}
                  onChange={setNewsletter}
                />
              </div>
            </div>

            <div className={toggleCss.root}>
              <div className={toggleCss.header}>Demo Day Updates</div>
              <div className={toggleCss.content}>
                <ToggleRow
                  css={toggleCss}
                  label="Receive Demo Day Updates"
                  desc="Get notified when registration opens, demo day begins and other relevant reminders."
                  checked={demoDay}
                  onChange={setDemoDay}
                />
              </div>
            </div>

            {/* New: production's SuggestedCandidatesEmail card, by class, in that card's slot. */}
            <div id="suggested-actions" ref={suggestedRef} className={prefs.root}>
              <div className={clsx(prefs.header, s.headerWithTag)}>
                Suggested Actions
                <Tag value="Experimental" variant="secondary" />
              </div>
              <div className={prefs.content}>
                <ToggleRow
                  css={prefs}
                  label="Receive suggested actions emails"
                  desc="Occasional follow-ups on teams and members you viewed. At most one every 90 days."
                  checked={suggested}
                  onChange={onSuggestedChange}
                />
              </div>
            </div>

            <div className={toggleCss.root}>
              <div className={toggleCss.header}>Investor Communications</div>
              <div className={toggleCss.content}>
                <ToggleRow
                  css={toggleCss}
                  label="Show Investor Profile on my public member page"
                  desc="Toggle to make your investor information visible to other network members and eligible for Demo Day invitations."
                  checked={investor}
                  onChange={setInvestor}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
