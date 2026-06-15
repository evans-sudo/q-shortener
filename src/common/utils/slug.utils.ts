import * as crypto from 'crypto';

export function generateSlug(): string {
  return crypto.randomBytes(4).toString('base64url').slice(0, 6);
}