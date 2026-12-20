import crypto from 'node:crypto';
import path from 'node:path';
import {
  BLOCKED_FILE_EXTENSIONS,
  MAX_NICKNAME_LENGTH,
} from '@pushpull/shared';

const ADJECTIVES = [
  'Swift',
  'Bright',
  'Calm',
  'Clever',
  'Coral',
  'Amber',
  'Solar',
  'Nordic',
  'Crisp',
  'Lucky',
];

const NOUNS = [
  'Fox',
  'Owl',
  'Lynx',
  'Falcon',
  'Otter',
  'Panda',
  'Heron',
  'Dolphin',
  'Badger',
  'Finch',
];

/** Generates a friendly default nickname when the user does not supply one. */
export function generateDefaultNickname(): string {
  const adj = ADJECTIVES[crypto.randomInt(0, ADJECTIVES.length)];
  const noun = NOUNS[crypto.randomInt(0, NOUNS.length)];
  return `${adj} ${noun}`;
}

/** Strips control characters, collapses whitespace, and enforces length limits. */
export function sanitizeNickname(raw?: string): string {
  if (!raw) {
    return generateDefaultNickname();
  }
  const cleaned = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NICKNAME_LENGTH);

  return cleaned.length > 0 ? cleaned : generateDefaultNickname();
}

const URL_CANDIDATE_REGEX = /https?:\/\/[^\s<>"'`]+/gi;

/**
 * Extracts unique, valid HTTP/HTTPS URLs from plain text.
 * Non-HTTP(S) protocols (such as javascript: or data:) are never returned.
 */
export function extractSafeUrls(text: string): string[] {
  const matches = text.match(URL_CANDIDATE_REGEX);
  if (!matches) {
    return [];
  }

  const seen = new Set<string>();
  const urls: string[] = [];

  for (const rawMatch of matches) {
    // Strip trailing punctuation commonly attached to URLs in prose.
    const trimmed = rawMatch.replace(/[.,;:!?)]+$/, '');
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        continue;
      }
      const normalized = parsed.toString();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        urls.push(normalized);
      }
    } catch {
      // Ignore malformed URL candidates.
    }
  }

  return urls;
}

/** Sanitizes an uploaded filename to prevent path traversal and control-char injection. */
export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || 'file');
  const cleaned = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'file';
  }

  const maxLen = 180;
  if (cleaned.length <= maxLen) {
    return cleaned;
  }

  const ext = path.extname(cleaned);
  const stem = cleaned.slice(0, Math.max(1, maxLen - ext.length));
  return `${stem}${ext}`;
}

/** Returns true if the filename has a disallowed executable extension. */
export function isBlockedFileExtension(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return BLOCKED_FILE_EXTENSIONS.includes(ext);
}
