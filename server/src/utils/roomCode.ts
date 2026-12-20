import crypto from 'node:crypto';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@pushpull/shared';

const ROOM_CODE_REGEX = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`,
);

/** Generates a cryptographically secure room code. */
export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const index = crypto.randomInt(0, ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[index];
  }
  return code;
}

/** Normalizes user-entered room codes by removing separators and uppercasing. */
export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase().replace(/[\s-]+/g, '');
}

/** Validates that a normalized room code matches the expected format. */
export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

/** Generates a cryptographically strong session token for room-scoped HTTP calls. */
export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}
