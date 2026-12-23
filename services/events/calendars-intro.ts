/*
 * Whether the Calendars page's intro was closed in this browser (LAB-3705): it shows until closed once. Signing in
 * clears localStorage, so it can show once more after that. With storage blocked it shows on every visit.
 */

const STORAGE_KEY = 'directory:calendarsIntroClosed';

export function isCalendarsIntroClosed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function rememberCalendarsIntroClosed(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, 'true');
  } catch {
    // Not remembered; it still closes for this visit.
  }
}
