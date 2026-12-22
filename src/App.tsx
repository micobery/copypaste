/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LogViewer } from './components/LogViewer';
import { MessageBoxCard } from './components/MessageBoxCard';
import {
  loadLocalRoom,
  loadSavedAuthorName,
  saveAuthorName,
  saveLocalRoom,
} from './utils/localStore';
import {
  BoxType,
  buildLogFileContent,
  buildLogFilename,
  DEFAULT_ROOM_ID,
  getLatestForBox,
  LogEntryItem,
  MAX_AUTHOR_NAME_LENGTH,
  RoomSnapshot,
  validateEntryInput,
} from './utils/logUtils';

const LOG_STORAGE_ID = DEFAULT_ROOM_ID;

export default function App() {
  const initialData = useMemo(() => loadLocalRoom(LOG_STORAGE_ID), []);

  const [authorName, setAuthorName] = useState<string>(() =>
    loadSavedAuthorName()
  );
  const [room, setRoom] = useState<RoomSnapshot>(initialData.room);
  const [entries, setEntries] = useState<LogEntryItem[]>(initialData.entries);

  const [topText, setTopText] = useState('');
  const [topError, setTopError] = useState<string | null>(null);

  const [bottomText, setBottomText] = useState('');
  const [bottomError, setBottomError] = useState<string | null>(null);

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 2500);
  }, []);

  const handleAuthorNameChange = (value: string) => {
    setAuthorName(value);
    saveAuthorName(value);
  };

  const latestTopEntry = useMemo(
    () => getLatestForBox(entries, 'message'),
    [entries]
  );
  const latestBottomEntry = useMemo(
    () => getLatestForBox(entries, 'reply'),
    [entries]
  );

  const handleSubmitBox = (boxType: BoxType) => {
    const rawText = boxType === 'message' ? topText : bottomText;
    const setError = boxType === 'message' ? setTopError : setBottomError;
    const clearText =
      boxType === 'message' ? () => setTopText('') : () => setBottomText('');

    const validation = validateEntryInput(
      rawText,
      authorName,
      'کاربر'
    );

    if (!validation.valid) {
      setError(validation.error || 'متن وارد شده معتبر نیست.');
      return;
    }

    setError(null);
    const now = Date.now();
    const newEntry: LogEntryItem = {
      id: `entry-${now}-${Math.random().toString(36).slice(2, 7)}`,
      roomId: LOG_STORAGE_ID,
      boxType,
      text: validation.cleanText,
      authorId: 'local',
      authorName: validation.cleanAuthorName,
      replyToId: boxType === 'reply' ? latestTopEntry?.id ?? '' : '',
      createdAtMs: now,
    };

    const nextEntries = [...entries, newEntry];
    const nextRoom: RoomSnapshot =
      boxType === 'message'
        ? {
            ...room,
            topBoxText: newEntry.text,
            topBoxAuthorName: newEntry.authorName,
            topBoxUpdatedAtMs: now,
            entryCount: nextEntries.length,
          }
        : {
            ...room,
            bottomBoxText: newEntry.text,
            bottomBoxAuthorName: newEntry.authorName,
            bottomBoxUpdatedAtMs: now,
            entryCount: nextEntries.length,
          };

    setEntries(nextEntries);
    setRoom(nextRoom);
    saveLocalRoom(LOG_STORAGE_ID, nextRoom, nextEntries);
    clearText();
    showNotice(
      boxType === 'message' ? 'پیام در فایل لاگ ثبت شد.' : 'پاسخ در فایل لاگ ثبت شد.'
    );
  };

  const handleDeleteEntry = (entryId: string) => {
    const nextEntries = entries.filter((e) => e.id !== entryId);
    const latestTop = getLatestForBox(nextEntries, 'message');
    const latestBottom = getLatestForBox(nextEntries, 'reply');
    const nextRoom: RoomSnapshot = {
      ...room,
      topBoxText: latestTop?.text ?? '',
      topBoxAuthorName: latestTop?.authorName ?? '',
      topBoxUpdatedAtMs: latestTop?.createdAtMs ?? null,
      bottomBoxText: latestBottom?.text ?? '',
      bottomBoxAuthorName: latestBottom?.authorName ?? '',
      bottomBoxUpdatedAtMs: latestBottom?.createdAtMs ?? null,
      entryCount: nextEntries.length,
    };
    setEntries(nextEntries);
    setRoom(nextRoom);
    saveLocalRoom(LOG_STORAGE_ID, nextRoom, nextEntries);
    showNotice('رکورد حذف شد.');
  };

  const handleClearAllEntries = () => {
    const emptyRoom: RoomSnapshot = {
      ...room,
      topBoxText: '',
      topBoxAuthorName: '',
      topBoxUpdatedAtMs: null,
      bottomBoxText: '',
      bottomBoxAuthorName: '',
      bottomBoxUpdatedAtMs: null,
      entryCount: 0,
    };
    setEntries([]);
    setRoom(emptyRoom);
    saveLocalRoom(LOG_STORAGE_ID, emptyRoom, []);
    setConfirmClearAll(false);
    showNotice('کل فایل لاگ پاک شد.');
  };

  const handleDownloadLog = () => {
    const rawLogContent = buildLogFileContent(LOG_STORAGE_ID, entries);
    const filename = buildLogFilename(LOG_STORAGE_ID);
    const blob = new Blob([`\uFEFF${rawLogContent}`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const displayedTopText = room.topBoxText || latestTopEntry?.text || '';
  const displayedTopAuthor =
    room.topBoxAuthorName || latestTopEntry?.authorName || '';
  const displayedTopTime =
    room.topBoxUpdatedAtMs ?? latestTopEntry?.createdAtMs ?? null;

  const displayedBottomText =
    room.bottomBoxText || latestBottomEntry?.text || '';
  const displayedBottomAuthor =
    room.bottomBoxAuthorName || latestBottomEntry?.authorName || '';
  const displayedBottomTime =
    room.bottomBoxUpdatedAtMs ?? latestBottomEntry?.createdAtMs ?? null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Header onDownloadLog={handleDownloadLog} entryCount={entries.length} />

        <main
          id="workspace"
          className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8"
        >
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                دفتر پیام و پاسخ
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                متن را در کادر بالا بنویسید، در کادر پایین پاسخ دهید و همه را در فایل{' '}
                <span dir="ltr" className="inline-block font-mono">
                  .log
                </span>{' '}
                ذخیره کنید.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="sender-name-input"
                  className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-700"
                >
                  نام (اختیاری)
                </label>
                <input
                  id="sender-name-input"
                  type="text"
                  value={authorName}
                  maxLength={MAX_AUTHOR_NAME_LENGTH}
                  onChange={(e) => handleAuthorNameChange(e.target.value)}
                  placeholder="مثلاً علی"
                  dir="auto"
                  className="min-h-[38px] w-32 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              {entries.length > 0 && !confirmClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                >
                  پاک کردن همه
                </button>
              )}

              {confirmClearAll && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAllEntries}
                    className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-rose-800"
                  >
                    بله، پاک شود
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    لغو
                  </button>
                </div>
              )}
            </div>
          </div>

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-900"
            >
              {notice}
            </div>
          )}

          <div className="flex flex-col gap-4">
            <MessageBoxCard
              id="top-box"
              stepNumber="۰۱"
              title="کادر بالا — پیام"
              subtitle="نوشتن و نمایش متن"
              textareaLabel="متن پیام کادر بالا"
              placeholder="متن خود را اینجا بنویسید..."
              submitLabel="ثبت پیام"
              latestHeading="آخرین پیام"
              latestText={displayedTopText}
              latestAuthorName={displayedTopAuthor}
              latestUpdatedAtMs={displayedTopTime}
              value={topText}
              error={topError}
              submitting={false}
              onChange={(val) => {
                setTopText(val);
                if (topError) setTopError(null);
              }}
              onSubmit={() => handleSubmitBox('message')}
              onClear={() => {
                setTopText('');
                setTopError(null);
              }}
            />

            <MessageBoxCard
              id="bottom-box"
              stepNumber="۰۲"
              title="کادر پایین — پاسخ"
              subtitle="نوشتن پاسخ"
              textareaLabel="متن پاسخ کادر پایین"
              placeholder="پاسخ خود را اینجا بنویسید..."
              submitLabel="ثبت پاسخ"
              latestHeading="آخرین پاسخ"
              latestText={displayedBottomText}
              latestAuthorName={displayedBottomAuthor}
              latestUpdatedAtMs={displayedBottomTime}
              value={bottomText}
              error={bottomError}
              submitting={false}
              onChange={(val) => {
                setBottomText(val);
                if (bottomError) setBottomError(null);
              }}
              onSubmit={() => handleSubmitBox('reply')}
              onClear={() => {
                setBottomText('');
                setBottomError(null);
              }}
            />

            <LogViewer
              roomId={LOG_STORAGE_ID}
              entries={entries}
              currentUserId={null}
              roomOwnerId={null}
              isCloudMode={false}
              onDeleteEntry={handleDeleteEntry}
            />
          </div>
        </main>

        <footer className="mt-8 border-t border-slate-200 bg-white py-5">
          <div className="mx-auto flex max-w-4xl flex-col gap-1 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              بدون نیاز به ورود یا اتاق — همه پیام‌ها در مرورگر ذخیره می‌شوند و هر زمان می‌توانید فایل{' '}
              <span dir="ltr" className="inline-block font-mono">
                .log
              </span>{' '}
              را دانلود کنید.
            </p>
            <p className="shrink-0 whitespace-nowrap text-slate-400">هم‌نویس</p>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
