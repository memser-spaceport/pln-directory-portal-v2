/**
 * Lets the partner sign-in page take over "this email has no account" from the shared auth error dialog (LAB-3563).
 * On that page the reader is offered a short sign-up form in place, with the email they just tried, instead of the
 * dialog that leads to the directory's sign-up. `SignInPanel` registers while it is mounted for a partner app;
 * everywhere else nothing is registered and the dialog opens as before.
 */
type Offer = (email?: string) => void;

let current: Offer | null = null;

export const partnerSignUp = {
  register(offer: Offer) {
    current = offer;
    return () => {
      if (current === offer) current = null;
    };
  },
  /** True when the page took the sign-up over, so the caller shows nothing itself. */
  offer(email?: string): boolean {
    if (!current) return false;
    current(email);
    return true;
  },
};
