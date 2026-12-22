/** "You're subscribed to <name>.", then what that gives (`calendarTexts().toast`), if anything. */
export function SubscribedToast({ name, notice }: { name: string; notice: string | null }) {
  return (
    <>
      You&apos;re subscribed to <strong>{name}</strong>.{notice && ` ${notice}`}
    </>
  );
}
