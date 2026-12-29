'use client';

import { useMemo } from 'react';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import * as yup from 'yup';

import { Checkbox } from '@/components/common/Checkbox';
import { FormField } from '@/components/form/FormField';
import { FormSelect } from '@/components/form/FormSelect';
import { useMemberFormOptions } from '@/services/members/hooks/useMemberFormOptions';
import { isJobSearchStatus, JOB_SEARCH_STATUS_OPTIONS, type JobSearchStatus } from '@/services/jobs/job-board-viewer';
import { JobSearchStatusInput } from '@/components/page/jobs/JobSearchStatusInput/JobSearchStatusInput';
// A leaf — its own stylesheet and an inline lock glyph, no member-editing
// imports behind it. That matters here specifically: this module is on the
// logged-out sign-up path, and `JobProfileDrawer` is loaded through
// `dynamic({ ssr: false })` precisely so a visitor never downloads that stack.
import { VisibilityPill } from '@/components/common/VisibilityPill';
import {
  CANDIDATES_SECTION_VISIBILITY,
  MEMBER_SECTION_VISIBILITY,
} from '@/components/page/member-details/constants/sectionVisibility';

// `FormField`'s own label/error pair, for the labels and the one error this
// group places by hand — `FormField` types `label` as a `string`, so neither a
// styled `(Optional)` nor a radio group can go through it.
import ff from '@/components/form/FormField/FormField.module.scss';

import s from './JobSignUpModal.module.scss';

/**
 * The account form's fields and schema, in one place, because it is about to
 * have two hosts.
 *
 * **Why now and not sooner.** The last pass on this dialog declined this
 * extraction and said exactly when to do it: "Production has one host, because
 * the second host *is* B. Extract when B arrives and supplies the second host —
 * at which point it is a pure move." B is the apply flow's step 2 for a visitor
 * with no account, and it is next. Two copies of a LinkedIn rule is two chances
 * for the board to disagree with itself about what a valid handle is.
 *
 * **The stylesheet stays `JobSignUpModal.module.scss`.** `.column`,
 * `.inputsLabel`, `.inputsWrapper` and `.separator` were
 * written for exactly these rows and are already tuned to them; a second sheet
 * restating them here is the drift this file exists to prevent. Whatever mounts
 * this supplies its own surrounding chrome and nothing else.
 *
 * **`layout` changes the arrangement and nothing else.** The pane pairs the two
 * short fields onto a line (`grid`); the modal stacks them, having no height to
 * save in a 440px dialog. A layout prop rather than a second copy of the group.
 *
 * **The job search status is exported separately**, as `JobSearchStatusField`,
 * because the two hosts frame it differently: the modal sets it below the
 * account questions as one more labelled field, while the pane gives it its own
 * card with the amber required treatment the profile step uses. It is still a
 * field of `accountSchema` and still lives in the same form — only where it is
 * drawn is the host's business.
 *
 * **Both hosts ask everything, and share one schema.** Every question is on
 * both doors and one schema judges them, so the two cannot disagree about what
 * a valid answer is. What differs between them is only where a field is drawn.
 *
 * **One rule is conditional, and only one:** the current role is required when
 * the PL-team box is ticked and optional otherwise, alongside the team select it
 * shares a row with. See the schema's note on `role` — a claim about an employer
 * that names no role is the half-answer that rule refuses, and someone with no
 * network team finishes their profile at the apply flow's profile step instead
 * of at the door.
 */

/** What the form holds. `company` is a react-select Option, not a string —
 *  `FormSelect` writes the whole option object into form state — so it is
 *  flattened to the team **uid** by `toAccountDetails` on the way out. */
export type AccountFormData = {
  email: string;
  name: string;
  linkedin: string;
  role: string;
  /**
   * "I work at a PL network startup" — the switch that reveals the
   * team select beside the role input.
   *
   * Form state rather than component state because it is an *answer*: it decides
   * whether `company` is a question this person was asked at all, and a value
   * that governs another value has to live where that value lives, or the two
   * disagree the moment the group unmounts and remounts — which it does, since
   * the modal and the drawer's step 2 are two hosts of one form.
   *
   * It is not sent anywhere. `toAccountDetails` flattens `company` to a team uid
   * and this stays behind, which is correct twice over: the endpoint has no such
   * field, and the sign-up payload is validated strictly enough that an extra key
   * is a refusal rather than an ignored extra.
   */
  onPlTeam: boolean;
  company?: { label: string; value: string } | null;
  /**
   * Where they are with job hunting.
   *
   * Asked on both doors, so a new account arrives with one of the two answers
   * `isJobProfileComplete` needs. The other is `role`, which is only required
   * alongside a PL-team claim — so an account made without one still lands on
   * the apply flow's profile step with something to fill in.
   *
   * Worth stating so nobody re-derives it: answering here does **not** skip that
   * step even for an account that arrives complete. The skip existed and was
   * removed on purpose (`useJobApplyFlow.ts`) — the step asks "I reviewed my
   * profile" now, which is a question a complete profile still has to answer.
   * What the answer buys is that the step arrives with one less card blocking.
   *
   * `''` rather than `null` for the empty state, so it is a string field like
   * every other member of this type and `required()` can speak for it.
   */
  jobSearchStatus: JobSearchStatus | '';
};

/** The flattened answers, as every consumer wants them: trimmed strings, and
 *  the company as the uid the sign-up endpoint takes. */
export interface AccountDetails {
  name: string;
  email: string;
  linkedin: string;
  role: string;
  /**
   * Null when the door that collected these did not ask.
   *
   * No such door exists today — both require the answer — so this is the
   * unreachable branch of `toAccountDetails`. Kept nullable anyway, because the
   * alternative is a non-null type whose only enforcement is that every current
   * caller happens to ask: a third door that skipped the question would then
   * satisfy the type by inventing a value, which is precisely the failure the
   * null is here to make impossible. A fabricated status is a claim about
   * someone's job hunt that they never made, and it is the one answer here the
   * product later shows back to them as their own.
   */
  jobSearchStatus: JobSearchStatus | null;
  /** The network team they picked as their current company, if any. */
  teamUid: string | null;
}

export const EMPTY_ACCOUNT_FORM: AccountFormData = {
  email: '',
  name: '',
  linkedin: '',
  role: '',
  /* Unticked, and that is the honest default: most people arriving at a public
     job board are not already on a PL network team, so the form opens in the
     shape that fits them and the select is something you ask for rather than
     something you dismiss. */
  onPlTeam: false,
  company: null,
  jobSearchStatus: '',
};

// Transcribed from ApplyForDemoDayModal's `applySchema` — same email domain-dot
// test, same LinkedIn handle-or-URL pair of patterns.
export const accountSchema = yup.object({
  email: yup
    .string()
    .email('Must be a valid email')
    .test('domain-has-dot', 'Email domain must contain a dot (e.g., example.com)', (value) => {
      if (!value) return true; // Let required() handle empty values
      const emailParts = value.split('@');
      if (emailParts.length !== 2) return false;
      return emailParts[1].includes('.');
    })
    .required('Email is required'),
  name: yup.string().required('Name is required'),
  linkedin: yup
    .string()
    .required('LinkedIn is required')
    .test('linkedin-url', 'Please enter a valid LinkedIn handle or URL', (value) => {
      if (!value || value.trim() === '') return false;

      const trimmedValue = value.trim();
      const linkedinUrlPattern = /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|pub|profile)\/[\w-]+\/?$/i;
      const linkedinHandlePattern = /^[\w-]{3,100}$/;

      return linkedinUrlPattern.test(trimmedValue) || linkedinHandlePattern.test(trimmedValue);
    }),
  /* Optional by default, required the moment the box is ticked.
     It was briefly required in both states, on the reasoning that the answer is
     worth the same either way — `isJobProfileComplete` is `role &&
     jobSearchStatus`, and a role is what an application is built out of. True,
     and still not a reason to *block* the door on it: someone with no network
     team is signing up to look around, and the profile step they meet when they
     do apply is where an incomplete profile is supposed to be finished. Ticking
     the box is a claim about an employer, and a claim about an employer that
     names no role is the half-answer this rule exists to refuse — which is why
     the requirement rides on the tick rather than on the field.

     A `test` rather than `.trim().required()`, because yup's `trim()` is a
     transform in non-strict mode and would quietly rewrite the submitted value;
     this only reads it.

     `.max(200)` is unconditional, and stays that way. It mirrors the wire
     schema: `jobBoardSignUpInputSchema` caps this at 200
     (`schema/job-applications.ts`) and `signUpToJobBoard` runs `parse()`
     synchronously, so an over-long role throws inside the mutation and comes
     back through the controller's generic catch as "We couldn't create your
     account just now. Please try again." — naming no field, and never
     succeeding on the retry it asks for. The cap is reachable from both states
     of the tick, because the input is on screen in both. */
  role: yup
    .string()
    .defined()
    .max(200, 'Current role must be 200 characters or fewer')
    .when('onPlTeam', {
      is: true,
      then: (schema) => schema.test('role-required', 'Current role is required', (value) => !!value?.trim()),
    }),
  /* Not sent anywhere, but no longer inert either: it is the condition on the
     two rules above and below. It is in the schema so `AccountFormData` and the
     resolver agree on the shape of the form — a key react-hook-form holds and
     yup has never heard of is exactly the drift this file exists to prevent. */
  onPlTeam: yup.boolean().default(false),
  /* Required when the box is ticked, and that is a deliberate reversal.
     It used to be optional in both states, on the reasoning that someone could
     be at a network team this closed list doesn't carry and requiring the select
     would turn an honest tick into a dead end.

     What that reasoning missed is where an unanswered tick lands. The backend
     files a sign-up as a Job Aspirant — apply-only, never reviewed by an admin,
     no "profile under review" banner — whenever no team comes with it
     (`hasSelectedTeam` in `job-openings-sign-up.service.ts`). So a tick with no
     team was not a softer version of the claim; it was the claim being dropped,
     silently, at the one point where saying "I'm on a PL team" is supposed to
     put the account in front of a human. Requiring the answer is what makes the
     tick mean what it says.

     The cost is real and is the dead end above: someone at a team the list
     doesn't carry can only untick and sign up as everyone else does. That is a
     worse form for them and a truthful account either way. */
  company: yup
    .mixed<{ label: string; value: string }>()
    .nullable()
    .when('onPlTeam', {
      is: true,
      then: (schema) => schema.required('Select your PL network team'),
    }),
  /* Required, on both doors, and that is the whole point of asking it.
     `oneOf` rather than a bare `required()` so a stale value from anywhere
     can't pass: the strings have to match the backend's wire enum exactly, and
     `not-looking` is filtered out because neither door offers it — a status
     that says "don't tell me about roles" is not an answer anyone gives while
     signing up *for a job board*. */
  jobSearchStatus: yup
    .string()
    .oneOf(
      JOB_SEARCH_STATUS_OPTIONS.filter((option) => option.value !== 'not-looking').map((option) => option.value),
      'Select where you are with job hunting',
    )
    .required('Select where you are with job hunting'),
});

/* (`accountSchemaWithoutJobSearchStatus` stood here — `accountSchema.shape()`
    with the status rule relaxed, for a modal that did not ask the question.
    Both doors ask it now, so the variant had no callers.

    Deleted rather than kept for a future third door. Two schemas for one form is
    exactly the drift this file was extracted to prevent, and an uncalled variant
    is the version of that drift nothing can catch: it cannot fail a test,
    because nothing renders the form it describes. If a door that skips the
    question ever arrives, `.shape()` is one line and this comment is the
    instructions.) */

/**
 * The red `*` every required label in the product carries, as a span rather than
 * `FormField`'s class.
 *
 * `JobSearchStatusField` below reaches for `${ff.label} ${ff.required}` and that
 * is right there, where the label is otherwise unstyled. It is not available
 * here: the asterisk lives on `.label.required:after`, so `ff.required` does
 * nothing without `ff.label`, and `ff.label` would set colour, size, weight,
 * line-height and margin a second time on a row that already has `.inputsLabel`
 * saying all five — leaving which one wins to stylesheet order.
 *
 * So the mark is drawn locally, to the same three declarations `FormField` uses.
 */
const RequiredMark = () => (
  <span className={s.requiredMark} aria-hidden="true">
    *
  </span>
);

/** What the caller reports back after trying to create the account. */
export type JobSignUpResult = { success: true } | { success: false; emailTaken?: boolean };

/**
 * What to show someone whose sign-up the server refused.
 *
 * Here rather than in either host, because there are two hosts now and a refusal
 * should read the same whichever door it came through.
 *
 * Named rather than vague. An earlier version deliberately blurred "email
 * exists" into a generic message to avoid an account-enumeration oracle — but
 * the endpoint answers 409 either way, so anyone probing reads it off the status
 * code and the vagueness only confuses the person who genuinely forgot they had
 * an account. (The oracle is worth raising about the endpoint itself, not
 * papering over here.)
 */
export const signUpFailureMessage = (result: Extract<JobSignUpResult, { success: false }>): string =>
  result.emailTaken
    ? 'This email already has an account. Sign in instead — your application picks up from there.'
    : 'We couldn’t create your account just now. Please try again.';

/** Form state → the shape the sign-up endpoint's caller wants. */
export const toAccountDetails = (data: AccountFormData): AccountDetails => ({
  name: data.name.trim(),
  email: data.email.trim(),
  linkedin: (data.linkedin ?? '').trim(),
  role: data.role.trim(),
  /* Narrowed rather than asserted, and `null` rather than a default.
     Every door asks now, and the schema makes this one of the offered statuses
     before a submit can happen, so the null branch is unreachable from both.
     It stays a narrowing rather than an assertion because the cost of the two
     being wrong is not symmetric: a stray `as JobSearchStatus` would turn a
     future unanswered form into a fabricated answer silently, whereas this turns
     it into an omitted key. It used to fall back to `open-to-right-role`, which
     would file a claim about someone's job hunt that they never made. The caller
     omits the key when this is null. */
  jobSearchStatus: isJobSearchStatus(data.jobSearchStatus) ? data.jobSearchStatus : null,
  teamUid: data.company?.value ?? null,
});

/**
 * The account questions. `layout` changes the arrangement and nothing else —
 * same fields, same order, same schema; a layout prop rather than a second copy
 * of the group.
 */
export function AccountFields({ layout = 'stack' }: { layout?: 'stack' | 'grid' } = {}) {
  const {
    setValue,
    trigger,
    formState: { isSubmitted, errors },
  } = useFormContext<AccountFormData>();
  /* `useWatch` and not `getValues`: this has to re-render on the tick, because
     the tick is what puts the select on screen. */
  const onPlTeam = useWatch<AccountFormData, 'onPlTeam'>({ name: 'onPlTeam' }) ?? false;

  /* Unticking clears the team rather than merely hiding it.
     A hidden select still holding "Filecoin Foundation" would submit an employer
     the person has just told the form they don't have — an answer that is
     invisible, kept, and wrong, which is the worst of the three outcomes. The
     switch owns the field it reveals, in both directions. */
  const toggleOnPlTeam = (next: boolean) => {
    setValue('onPlTeam', next, { shouldDirty: true });
    if (!next) setValue('company', null, { shouldDirty: true });

    /* The tick changes which rule `role` and `company` are judged by, so any
       verdict already on screen is now about the wrong one — untick with an
       empty required role and the error outlives the requirement.

       Both fields, not just the team: role's rule moves with the tick again, so
       a "Current role is required" left over from the ticked state has to go the
       moment the claim is withdrawn.

       Guarded rather than unconditional, because the same call in the other
       direction would be a form that starts complaining the instant you tell it
       something true. Re-run only when there is a verdict to correct: after a
       submit attempt, or while an error from `mode: 'onBlur'` is showing. */
    if (isSubmitted || errors.role || errors.company) void trigger(['role', 'company']);
  };

  // The same teams source production's sign-up wizard uses, minus projects —
  // the field asks for a current company, not a contribution.
  const { data: formOptions } = useMemberFormOptions();
  const companyOptions = useMemo(
    () =>
      (formOptions?.teams ?? [])
        .map((item: { teamUid: string; teamTitle: string }) => ({ value: item.teamUid, label: item.teamTitle }))
        .sort((a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label)),
    [formOptions],
  );

  return (
    /* The group carries its own 24px rhythm rather than inheriting one.
       This was a fragment, which worked for exactly as long as the sign-up modal
       was the only host: `.form` there is a 24px column, so the fragment's
       children picked the spacing up from it. The apply flow's step 2 is the
       second host, and it mounts this inside `DetailsSection` — whose `.root`
       ships `gap` **commented out** (`DetailsSection.module.scss:15`) so callers
       space themselves. A fragment there gets nothing, and the rows sat flush
       against each other.

       Nothing changes for the modal: `.form`'s gap now falls between this
       wrapper and its siblings instead of between these fields, and the wrapper
       reinstates the same 24px inside. */
    <div className={s.fieldStack}>
      {/* The two short ones, always wrapped so the arrangement is the wrapper's
          business in both layouts: `stack` gives them the same 24px column the
          rest of the group sits in, `grid` puts them on one line. */}
      <div className={layout === 'grid' ? s.fieldPair : s.fieldStack}>
        <FormField name="email" label="Email address" placeholder="you@company.com" isRequired />

        <FormField name="name" label="Full name" placeholder="Enter your full name" isRequired />
      </div>

      <FormField
        name="linkedin"
        label="LinkedIn profile"
        placeholder="eg., johndoe or https://linkedin.com/in/johndoe"
        isRequired
        description="Shown on your profile, alongside your other links."
      />

      {/* The switch, and what it is for.

          The row below used to put the team select in front of everyone, and for
          almost everyone the only correct answer was to leave it alone — a closed
          list of network teams reads as a wall to every visitor not on one. Now
          the default form is the one that fits them: a role input and nothing
          else. Ticking the box is what asks for the select, which turns "leave it
          blank if this isn't you" into "say so, and we'll ask".

          First person ("I work at…") rather than the form's usual
          noun-phrase labels, and deliberately: every other line in this group
          names a thing to fill in, and this one is a claim the person is making
          about themselves. Same voice the design system uses for its other
          checkbox, "I'm an accredited investor under SEC rules".

          The `<label>` wraps both, so the sentence is the hit area — a 20px box
          is a small target and the words beside it are the obvious one. */}
      <div className={s.checkboxGroup}>
        <label className={s.checkboxRow}>
          <Checkbox checked={onPlTeam} onChange={toggleOnPlTeam} />I work at a PL network startup
        </label>

        <div className={s.column}>
          {/* The label is constant and the mark is what moves.
              It used to grow a second noun with the tick ("Current role & PL
              network team") so that one label could name both inputs under it.
              The design marks the row `Current role` in both states, and that is
              takeable for a reason the old label could not supply: each input
              carries its own accessible name below, so the visible label no
              longer has to do the naming for two fields at once.

              What the label carries is the rule, and the rule follows the tick
              again (see the schema's note on `role`). The mark appears with the
              requirement it describes — and there is no `(Optional)` in the
              other state, per the design. That asymmetry is deliberate:
              unmarked-and-optional costs nothing, while unmarked-and-required is
              a form refusing to submit over a field it never flagged.

              One mark for the row rather than one per field, because the tick
              makes both required together — the team by the schema's note on
              `company`, the role by its own. */}
          <div className={s.inputsLabel}>
            Current role
            {onPlTeam && <RequiredMark />}
          </div>
          <div className={s.inputsWrapper}>
            {/* `aria-label` because this input has no `label` of its own and the
                `.inputsLabel` above is a plain div associated with neither half
                of the row. It was already unnamed to a screen reader; shortening
                the visible label is what makes fixing it non-optional. */}
            <FormField name="role" placeholder="Enter your current role" aria-label="Current role" />
            {/* The `@` and the select appear together or not at all. The
                separator is punctuation *between* two fields; on its own beside a
                single input it is a dangling preposition — a row that looks like
                it lost something. So the reveal is the whole right-hand half. */}
            {onPlTeam && (
              <>
                <span className={s.separator}>@</span>
                {/* "Select a team", not "Select a company": this list is network
                    teams, not employers at large. The distinction used to be
                    carried by the label above and now lives in the select's own
                    accessible name, which is the only place left that says it. */}
                <FormSelect
                  name="company"
                  placeholder="Select a team"
                  isClearable
                  options={companyOptions}
                  aria-label="PL network team"
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * What this press does, and what it doesn't — the one line under the form.
 *
 * **It follows the PL-team tick, because the two answers are genuinely
 * different.** A sign-up that names a network team is filed as a regular member
 * and the PL team reviews it. One that doesn't is filed as a Job Aspirant:
 * apply-only, never reviewed, and shown no "profile under review" banner
 * anywhere in the product. One sentence cannot be true of both.
 *
 * **What it used to say, for everyone:** *"The PL team reviews new accounts
 * first — you can browse every role while you wait, and applying opens up once
 * you're approved."* Both clauses were false for the majority reader. No admin
 * reviews an aspirant, so there is no "first" and no approval coming; and
 * applying stopped being gated on approval when the board dropped that rule —
 * the 403 it names is dead enough that `applyFailureMessage` keeps its handler
 * only for a deploy where this frontend runs ahead of an older API. It was also
 * the likeliest reason someone would go hunting for a review banner that, for
 * them, is deliberately absent.
 *
 * **Both variants keep the half that was always true and is still the only
 * thing nothing else on the card says:** this press sends nothing to a hiring
 * team. That is the reassurance the sentence exists for — it is the flow's
 * pending-never-claims-applied rule, at the moment trust is being asked for.
 *
 * One sentence each, and deliberately no longer than the line they replace.
 * This ran to four rendered lines once before and pushed "Already have an
 * account? Sign in" off the bottom of any window shorter than ~730px, hiding the
 * escape from the only people with no use for the form above it.
 */
export function SignUpReviewNote() {
  const onPlTeam = useWatch<AccountFormData, 'onPlTeam'>({ name: 'onPlTeam' }) ?? false;

  return (
    <p className={s.body}>
      {onPlTeam
        ? // True for them, and the second clause matters as much as the first:
          // the pending banner they will meet on the board says the same thing
          // ("Nothing here is waiting on it"), so the two surfaces agree about
          // what the review does and doesn't hold up.
          'Creating your account sends nothing to a hiring team. The PL team reviews network-team accounts; applying never waits on that.'
        : // No review to name, so the sentence stops at what is true: the account
          // exists after this press, and applying is the next thing they do.
          "Creating your account sends nothing to a hiring team — you'll browse and apply once you're signed in."}
    </p>
  );
}

/**
 * The status, bound to the account form, for a host that wants to frame it
 * itself — the apply flow's step 2 draws it inside a card with the amber
 * required strip, where a plain label would be a second way of saying required.
 */
export function useJobSearchStatus() {
  const isJobAspirant = useSignsUpAsJobAspirant();
  const { control } = useFormContext<AccountFormData>();
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: 'jobSearchStatus' });

  return {
    /* Narrowed on the way out so a host never has to think about the `''` the
       empty form starts with. */
    value: isJobSearchStatus(field.value) ? field.value : null,
    onChange: field.onChange as (next: JobSearchStatus) => void,
    error: error?.message ?? null,
    answered: isJobSearchStatus(field.value),
    isJobAspirant,
  };
}

/** Whether the account this form creates is a Job Aspirant: it is, unless a PL team is claimed. */
function useSignsUpAsJobAspirant(): boolean {
  return !useWatch<AccountFormData, 'onPlTeam'>({ name: 'onPlTeam' });
}

/**
 * Who will see the status, for the account this form creates. Without a PL team
 * the sign-up makes a Job Aspirant, and the Candidates page lists them at once
 * (this form does not offer "Not looking"). With one it makes a regular member,
 * whom that page never lists.
 */
export function SignUpStatusPill({ jobAspirantLabel }: { jobAspirantLabel?: string } = {}) {
  const isJobAspirant = useSignsUpAsJobAspirant();
  const { label } = (isJobAspirant ? CANDIDATES_SECTION_VISIBILITY : MEMBER_SECTION_VISIBILITY).jobSearchStatus;

  return <VisibilityPill label={isJobAspirant && jobAspirantLabel ? jobAspirantLabel : label} />;
}

/**
 * The status as one more labelled field — the modal's framing, where the form is
 * a flat column and every other question wears a `FormField` label.
 *
 * It carries the required asterisk `Email address` does: a form that refuses to
 * submit without a field it has not marked required is worse than one with no
 * marking system at all.
 */
export function JobSearchStatusField() {
  const { value, onChange, error, isJobAspirant } = useJobSearchStatus();

  return (
    <div className={s.column}>
      {/* `ff.labelWrapper` is already `flex` / `space-between` / full-width — it
          exists so `FormField` can put a hint opposite a label — so the pill
          needs no rule of its own. The pill answers the first question anyone
          asks of a field about their own job hunt, and it has to be answered
          *beside* the question rather than under it: by the time it is read as a
          footnote, the decision whether to answer honestly is already made. */}
      <div className={ff.labelWrapper}>
        <span className={`${ff.label} ${ff.required}`}>Job search status</span>
        <SignUpStatusPill jobAspirantLabel="Shown on Candidates page" />
      </div>
      <JobSearchStatusInput
        isJobAspirant={isJobAspirant}
        jobAspirantNote="The Candidates page isn’t public. Eligible founders, team leads, and recruiters at PL Portfolio teams can see your profile there."
        name="signup-job-search-status"
        value={value}
        onChange={onChange}
        hiddenValues={['not-looking']}
      />
      {error && <p className={ff.errorMsg}>{error}</p>}
    </div>
  );
}
