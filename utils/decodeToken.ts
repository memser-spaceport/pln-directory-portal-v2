import { decode } from 'jsonwebtoken';

/** Server code only: `jsonwebtoken` is heavy, and the browser reads a token with `readTokenPayload`. */
export const decodeToken = (token: string): any => {
  return decode(token);
};
