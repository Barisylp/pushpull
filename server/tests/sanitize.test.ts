import { describe, expect, it } from 'vitest';
import { ROOM_CODE_LENGTH } from '@pushpull/shared';
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from '../src/utils/roomCode.js';
import {
  extractSafeUrls,
  isBlockedFileExtension,
  sanitizeFilename,
  sanitizeNickname,
} from '../src/utils/sanitize.js';

describe('roomCode utilities', () => {
  it('generates valid codes of the expected length', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(isValidRoomCode(code)).toBe(true);
      codes.add(code);
    }
    expect(codes.size).toBe(50);
  });

  it('normalizes lowercase and hyphenated room codes', () => {
    const code = generateRoomCode();
    const formatted = ` ${code.slice(0, 4).toLowerCase()}-${code.slice(4).toLowerCase()} `;
    expect(normalizeRoomCode(formatted)).toBe(code);
  });

  it('rejects ambiguous characters and wrong lengths', () => {
    expect(isValidRoomCode('0000OOOO')).toBe(false);
    expect(isValidRoomCode('1111IIII')).toBe(false);
    expect(isValidRoomCode('SHORT')).toBe(false);
  });
});

describe('sanitize utilities', () => {
  it('strips control characters and trims nicknames', () => {
    expect(sanitizeNickname('  Alice\u0000\n  Phone  ')).toBe('Alice Phone');
  });

  it('generates a fallback nickname for empty input', () => {
    expect(sanitizeNickname('   ').length).toBeGreaterThan(0);
  });

  it('extracts valid http/https URLs and ignores unsafe protocols', () => {
    const text =
      'Check https://example.com/path?a=1. Also http://192.168.1.5:3000/test, and ignore javascript:alert(1) or data:text/html,hi';
    expect(extractSafeUrls(text)).toEqual([
      'https://example.com/path?a=1',
      'http://192.168.1.5:3000/test',
    ]);
  });

  it('prevents path traversal in filenames', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('..\\..\\secret.txt')).toBe('secret.txt');
    expect(sanitizeFilename('report:2026?.pdf')).toBe('report_2026_.pdf');
  });

  it('flags blocked executable extensions and allows safe files', () => {
    expect(isBlockedFileExtension('malware.EXE')).toBe(true);
    expect(isBlockedFileExtension('script.ps1')).toBe(true);
    expect(isBlockedFileExtension('photo.png')).toBe(false);
    expect(isBlockedFileExtension('archive.zip')).toBe(false);
  });
});
