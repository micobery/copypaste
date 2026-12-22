import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TEXT_LENGTH,
  sanitizeRoomId,
  validateEntryInput,
  formatLogLine,
  buildLogFileContent,
  filterLogEntries,
  buildLogFilename,
  getLatestForBox,
  type LogEntryItem,
} from './logUtils';

const sampleEntries: LogEntryItem[] = [
  {
    id: 'e1',
    roomId: 'team-room',
    boxType: 'message',
    text: 'سلام، متن اول برای بررسی.',
    authorId: 'u1',
    authorName: 'Ali',
    replyToId: '',
    createdAtMs: Date.UTC(2026, 11, 22, 10, 5, 30),
  },
  {
    id: 'e2',
    roomId: 'team-room',
    boxType: 'reply',
    text: 'خط اول\nخط دوم پاسخ',
    authorId: 'u2',
    authorName: 'Sara',
    replyToId: 'e1',
    createdAtMs: Date.UTC(2026, 11, 22, 10, 8, 12),
  },
];

test('sanitizeRoomId normalizes valid codes and rejects invalid ones', () => {
  assert.equal(sanitizeRoomId('  My Room_12  '), 'my-room_12');
  assert.equal(sanitizeRoomId('   '), null);
  assert.equal(sanitizeRoomId('!!!'), null);
  assert.equal(sanitizeRoomId('a'.repeat(65)), null);
});

test('validateEntryInput rejects empty/whitespace and oversized text', () => {
  const emptyRes = validateEntryInput('   \n\t  ', 'Ali');
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.error);

  const longRes = validateEntryInput('x'.repeat(MAX_TEXT_LENGTH + 1), 'Ali');
  assert.equal(longRes.valid, false);
  assert.equal(longRes.cleanText.length, MAX_TEXT_LENGTH);

  const okRes = validateEntryInput('  Hello world  ', '');
  assert.equal(okRes.valid, true);
  assert.equal(okRes.cleanText, 'Hello world');
  assert.equal(okRes.cleanAuthorName, 'کاربر مهمان');
});

test('formatLogLine formats single-line and multi-line entries cleanly', () => {
  const line1 = formatLogLine(sampleEntries[0], true);
  assert.equal(
    line1,
    '[2026-12-22 10:05:30] [پیام] Ali: سلام، متن اول برای بررسی.'
  );

  const line2 = formatLogLine(sampleEntries[1], true);
  assert.equal(
    line2,
    '[2026-12-22 10:08:12] [پاسخ] Sara: خط اول\n    خط دوم پاسخ'
  );
});

test('buildLogFileContent creates chronological UTF-8 log with header', () => {
  const reversed = [...sampleEntries].reverse();
  const content = buildLogFileContent('team-room', reversed, true);
  assert.ok(content.includes('# Hamnevis Log'));
  assert.ok(content.includes('# Entries: 2'));
  const pos1 = content.indexOf('سلام، متن اول');
  const pos2 = content.indexOf('خط اول');
  assert.ok(pos1 > 0 && pos2 > pos1);
});

test('filterLogEntries filters by boxType, search query, and sort direction', () => {
  const onlyReplies = filterLogEntries(sampleEntries, 'reply', '', 'desc');
  assert.equal(onlyReplies.length, 1);
  assert.equal(onlyReplies[0].id, 'e2');

  const searchAli = filterLogEntries(sampleEntries, 'all', 'ali', 'asc');
  assert.equal(searchAli.length, 1);
  assert.equal(searchAli[0].id, 'e1');

  const latestDesc = filterLogEntries(sampleEntries, 'all', '', 'desc');
  assert.equal(latestDesc[0].id, 'e2');
});

test('getLatestForBox and buildLogFilename return accurate results', () => {
  assert.equal(getLatestForBox(sampleEntries, 'message')?.id, 'e1');
  assert.equal(getLatestForBox(sampleEntries, 'reply')?.id, 'e2');
  const filename = buildLogFilename('Team Room', Date.UTC(2026, 11, 22, 12, 0));
  assert.match(filename, /^hamnevis-log-20261222\.log$/);
});
