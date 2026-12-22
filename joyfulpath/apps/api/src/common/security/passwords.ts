import { BadRequestException } from '@nestjs/common';
import { randomInt } from 'crypto';

// No look-alike characters (0/O, 1/l/I), so printed login cards are easy to type.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A random one-time password for accounts that staff create. Users must change it at first login. */
export function generateTempPassword(length = 10): string {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

export const MIN_PASSWORD_LENGTH = 8;

export function assertStrongEnough(
  password: unknown,
): asserts password is string {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new BadRequestException(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
}
