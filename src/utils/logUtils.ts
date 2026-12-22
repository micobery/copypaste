export type BoxType = 'message' | 'reply';
export type LogFilter = 'all' | BoxType;

// Synchronized verbatim with firebase-blueprint.json
export const MAX_ROOM_ID_LENGTH = 64;
export const MAX_TITLE_LENGTH = 80;
export const MAX_AUTHOR_NAME_LENGTH = 60;
export const MAX_TEXT_LENGTH = 5000;
export const MAX_ENTRY_ID_LENGTH = 128;
export const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DEFAULT_ROOM_ID = 'atagh-asli';

export interface LogEntryItem {
  id: string;
  roomId: string;
  boxType: BoxType;
  text: string;
  authorId: string;
  authorName: string;
  replyToId: string;
  createdAtMs: number;
}

export interface RoomSnapshot {
  roomId: string;
  title: string;
  ownerId: string;
  isOpen: boolean;
  topBoxText: string;
  topBoxAuthorName: string;
  topBoxUpdatedAtMs: number | null;
  bottomBoxText: string;
  bottomBoxAuthorName: string;
  bottomBoxUpdatedAtMs: number | null;
  entryCount: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  cleanText: string;
  cleanAuthorName: string;
}

/**
 * Normalizes and validates a room code against firebase-blueprint.json constraints.
 */
export function sanitizeRoomId(raw: string): string | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');

  if (!normalized || normalized.length > MAX_ROOM_ID_LENGTH) {
    return null;
  }
  if (!ROOM_ID_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Validates and sanitizes an outgoing message or reply payload before storage.
 */
export function validateEntryInput(
  rawText: string,
  rawAuthorName: string,
  fallbackAuthorName = 'کاربر مهمان'
): ValidationResult {
  const cleanText = rawText.trim();
  const trimmedAuthor = rawAuthorName.trim();
  const cleanAuthorName = (trimmedAuthor || fallbackAuthorName).slice(
    0,
    MAX_AUTHOR_NAME_LENGTH
  );

  if (!cleanText) {
    return {
      valid: false,
      error: 'لطفاً قبل از ارسال، متنی داخل کادر بنویسید.',
      cleanText: '',
      cleanAuthorName,
    };
  }

  if (cleanText.length > MAX_TEXT_LENGTH) {
    return {
      valid: false,
      error: `طول متن نباید بیشتر از ${MAX_TEXT_LENGTH} کاراکتر باشد.`,
      cleanText: cleanText.slice(0, MAX_TEXT_LENGTH),
      cleanAuthorName,
    };
  }

  return {
    valid: true,
    cleanText,
    cleanAuthorName,
  };
}

/**
 * Formats a unix millisecond timestamp deterministically as YYYY-MM-DD HH:MM:SS.
 */
export function formatLogTimestamp(ms: number, useUtc = false): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (useUtc) {
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
      d.getUTCDate()
    )} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(
      d.getUTCSeconds()
    )}`;
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Formats a short clock time (HH:MM) for UI tables.
 */
export function formatShortTime(ms: number | null): string {
  if (!ms) return '—';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Converts a single log entry into a readable plain-text .log line.
 */
export function formatLogLine(entry: LogEntryItem, useUtc = false): string {
  const timestamp = formatLogTimestamp(entry.createdAtMs, useUtc);
  const typeLabel = entry.boxType === 'message' ? 'پیام' : 'پاسخ';
  const author = entry.authorName.replace(/[\r\n]+/g, ' ').trim();
  const normalizedText = entry.text.replace(/\r\n/g, '\n');
  if (!normalizedText.includes('\n')) {
    return `[${timestamp}] [${typeLabel}] ${author}: ${normalizedText}`;
  }
  const indentedLines = normalizedText
    .split('\n')
    .map((line, index) => (index === 0 ? line : `    ${line}`))
    .join('\n');
  return `[${timestamp}] [${typeLabel}] ${author}: ${indentedLines}`;
}

/**
 * Builds the complete UTF-8 .log file content for a room.
 */
export function buildLogFileContent(
  _roomId: string,
  entries: LogEntryItem[],
  useUtc = false
): string {
  const sorted = [...entries].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const header = [
    `# Hamnevis Log`,
    `# Entries: ${sorted.length}`,
    `# ------------------------------------------------------------`,
  ].join('\n');

  if (sorted.length === 0) {
    return `${header}\n(هیچ پیامی ثبت نشده است)\n`;
  }

  return `${header}\n${sorted.map((entry) => formatLogLine(entry, useUtc)).join('\n')}\n`;
}

/**
 * Filters and sorts log entries chronologically (newest or oldest first).
 */
export function filterLogEntries(
  entries: LogEntryItem[],
  filter: LogFilter,
  query: string,
  sortDirection: 'asc' | 'desc' = 'desc'
): LogEntryItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = entries.filter((entry) => {
    if (filter !== 'all' && entry.boxType !== filter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      entry.text.toLowerCase().includes(normalizedQuery) ||
      entry.authorName.toLowerCase().includes(normalizedQuery)
    );
  });

  return filtered.sort((a, b) =>
    sortDirection === 'asc'
      ? a.createdAtMs - b.createdAtMs
      : b.createdAtMs - a.createdAtMs
  );
}

/**
 * Builds a clean filename for downloading the room log.
 */
export function buildLogFilename(_roomId: string, nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  return `hamnevis-log-${datePart}.log`;
}

/**
 * Sorts entries oldest-first and returns the latest entry for a given box type.
 */
export function getLatestForBox(
  entries: LogEntryItem[],
  boxType: BoxType
): LogEntryItem | null {
  let latest: LogEntryItem | null = null;
  for (const entry of entries) {
    if (entry.boxType !== boxType) continue;
    if (!latest || entry.createdAtMs >= latest.createdAtMs) {
      latest = entry;
    }
  }
  return latest;
}
