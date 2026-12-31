/**
 * The payload of a JWT, or null when it cannot be read. For the browser, for example to learn when a session ends.
 * It does not check the signature, so never use it to decide what somebody may do.
 */
export function readTokenPayload(token: string): Record<string, any> | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
