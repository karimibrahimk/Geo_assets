import { pbkdf2, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

/**
 * Password hashing of ADR-0007 (as mapped by ADR-0019): PBKDF2-HMAC-SHA512, 220,000 iterations, 16-byte salt,
 * 32-byte key. Stored as `pbkdf2-sha512$220000$<salt base64>$<hash base64>`, so the cost can be raised later and old
 * hashes still verify.
 */
const pbkdf2Async = promisify(pbkdf2);
const SCHEME = 'pbkdf2-sha512';
export const PASSWORD_ITERATIONS = 220_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await pbkdf2Async(password, salt, PASSWORD_ITERATIONS, KEY_BYTES, 'sha512');
  return `${SCHEME}$${PASSWORD_ITERATIONS}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterationsText, saltText, keyText] = stored.split('$');
  const iterations = Number(iterationsText);
  if (scheme !== SCHEME || !Number.isInteger(iterations) || iterations < 1 || !saltText || !keyText) {
    return false;
  }
  const expected = Buffer.from(keyText, 'base64');
  const actual = await pbkdf2Async(password, Buffer.from(saltText, 'base64'), iterations, expected.length, 'sha512');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** A generated password for demo accounts (printed once by `seed`). No look-alike characters. */
export function generatePassword(length = 20): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[randomInt(alphabet.length)];
  return out;
}
