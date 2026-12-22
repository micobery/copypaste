import { useState } from 'react';
import { Check, Copy, Download, Search, Trash2 } from 'lucide-react';
import {
  buildLogFileContent,
  buildLogFilename,
  filterLogEntries,
  formatLogTimestamp,
  LogEntryItem,
  LogFilter,
} from '../utils/logUtils';

interface LogViewerProps {
  roomId: string;
  entries: LogEntryItem[];
  currentUserId: string | null;
  roomOwnerId: string | null;
  isCloudMode: boolean;
  onDeleteEntry: (entryId: string) => void;
}

export function LogViewer({
  roomId,
  entries,
  currentUserId,
  roomOwnerId,
  isCloudMode,
  onDeleteEntry,
}: LogViewerProps) {
  const [viewMode, setViewMode] = useState<'table' | 'raw'>('table');
  const [filter, setFilter] = useState<LogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLog, setCopiedLog] = useState(false);

  const visibleEntries = filterLogEntries(entries, filter, searchQuery, 'desc');
  const rawLogContent = buildLogFileContent(roomId, entries);

  const handleDownloadLog = () => {
    const filename = buildLogFilename(roomId);
    // Prefix UTF-8 BOM so Persian text opens accurately in Windows Notepad and editors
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

  const handleCopyLog = async () => {
    try {
      await navigator.clipboard.writeText(rawLogContent);
      setCopiedLog(true);
      window.setTimeout(() => setCopiedLog(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const canDelete = (entry: LogEntryItem) => {
    if (!isCloudMode) return true;
    if (!currentUserId) return false;
    return entry.authorId === currentUserId || roomOwnerId === currentUserId;
  };

  return (
    <section
      id="log-section"
      aria-labelledby="log-section-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="log-section-heading"
            className="text-lg font-bold text-slate-900"
          >
            ۰۳. فایل لاگ و تاریخچه گفتگو
          </h2>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {entries.length} رکورد ثبت‌شده · خروجی استاندارد متنی با پسوند{' '}
            <span dir="ltr" className="inline-block font-mono">
              .log
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLog}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {copiedLog ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی لاگ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadLog}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              دانلود فایل{' '}
              <span dir="ltr" className="inline-block font-mono">
                .log
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Controls row: view toggle, filter tabs, and search */}
      <div className="mt-4 flex flex-col gap-3 border-b border-slate-200 pb-3.5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="نوع نمایش لاگ"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              نمای جدولی
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'raw'}
              onClick={() => setViewMode('raw')}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'raw'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              متن خام{' '}
              <span dir="ltr" className="inline-block font-mono">
                .log
              </span>
            </button>
          </div>

          {viewMode === 'table' && (
            <div
              role="tablist"
              aria-label="فیلتر بر اساس کادر"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  { id: 'all', label: 'همه' },
                  { id: 'message', label: 'پیام‌ها' },
                  { id: 'reply', label: 'پاسخ‌ها' },
                ] as { id: LogFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {viewMode === 'table' && (
          <div className="relative w-full md:w-64">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="log-search-input" className="sr-only">
              جستجو در تاریخچه لاگ
            </label>
            <input
              id="log-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در متن یا نام..."
              dir="auto"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-3 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>
        )}
      </div>

      {/* Content */}
      {viewMode === 'raw' ? (
        <pre
          dir="auto"
          data-testid="raw-log-preview"
          className="mt-4 max-h-[420px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100 whitespace-pre-wrap break-words"
        >
          {rawLogContent}
        </pre>
      ) : entries.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            هنوز پیامی در فایل لاگ ذخیره نشده است.
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            اولین متن یا پاسخ خود را در یکی از دو کادر بالا بنویسید و ثبت کنید تا بلافاصله اینجا قرار بگیرد.
          </p>
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-600">
            موردی مطابق فیلتر یا جستجوی شما پیدا نشد.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-medium text-teal-700 hover:underline"
          >
            نمایش همه پیام‌ها
          </button>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-slate-100">
          {visibleEntries.map((entry) => (
            <article
              key={entry.id}
              data-testid="log-entry-row"
              className="flex flex-col gap-2 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span
                    className={
                      entry.boxType === 'message'
                        ? 'font-semibold text-teal-700'
                        : 'font-semibold text-slate-700'
                    }
                  >
                    {entry.boxType === 'message' ? 'پیام (کادر اول)' : 'پاسخ (کادر دوم)'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800">
                    {entry.authorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <time
                    className="font-mono text-[11px] tabular-nums text-slate-500"
                    dir="ltr"
                  >
                    {formatLogTimestamp(entry.createdAtMs)}
                  </time>
                </div>
                <p
                  dir="auto"
                  className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-900"
                >
                  {entry.text}
                </p>
              </div>

              {canDelete(entry) && (
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  aria-label={`حذف ${entry.boxType === 'message' ? 'پیام' : 'پاسخ'} ${entry.authorName}`}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 self-end whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 sm:self-start"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
