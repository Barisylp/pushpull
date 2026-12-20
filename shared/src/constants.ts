export const APP_NAME = 'PushPull';

/** Unambiguous uppercase alphanumeric alphabet (omits 0, O, 1, I). */
export const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** 8 characters over a 32-char alphabet provides 40 bits of entropy. */
export const ROOM_CODE_LENGTH = 8;

/** Maximum file size accepted for relayed transfers (100 MB). */
export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

/** Maximum length for a single text or link message. */
export const MAX_TEXT_LENGTH = 50_000;

/** Maximum length for a device nickname. */
export const MAX_NICKNAME_LENGTH = 32;

/** Maximum number of concurrent devices allowed in a single room. */
export const MAX_ROOM_DEVICES = 20;

/** Maximum number of transfer items kept in memory per room. */
export const MAX_ROOM_HISTORY = 100;

/** Default lifetime for temporary uploaded files (15 minutes). */
export const DEFAULT_FILE_TTL_MS = 15 * 60 * 1000;

/** High-risk executable file extensions rejected by default. */
export const BLOCKED_FILE_EXTENSIONS: readonly string[] = [
  '.exe',
  '.bat',
  '.cmd',
  '.com',
  '.msi',
  '.scr',
  '.pif',
  '.vbs',
  '.vbe',
  '.hta',
  '.cpl',
  '.dll',
  '.ps1',
];
