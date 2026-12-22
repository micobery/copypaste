import { FormEvent, KeyboardEvent } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { formatShortTime, MAX_TEXT_LENGTH } from '../utils/logUtils';

interface MessageBoxCardProps {
  id: string;
  stepNumber: string;
  title: string;
  subtitle: string;
  textareaLabel: string;
  placeholder: string;
  submitLabel: string;
  latestHeading: string;
  latestText: string;
  latestAuthorName: string;
  latestUpdatedAtMs: number | null;
  value: string;
  error: string | null;
  submitting: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function MessageBoxCard({
  id,
  stepNumber,
  title,
  subtitle,
  textareaLabel,
  placeholder,
  submitLabel,
  latestHeading,
  latestText,
  latestAuthorName,
  latestUpdatedAtMs,
  value,
  error,
  submitting,
  onChange,
  onSubmit,
  onClear,
}: MessageBoxCardProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2
          id={`${id}-heading`}
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          {stepNumber}. {title}
        </h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {/* Latest shared text view so the other person immediately reads it */}
      <div className="mt-3 rounded-lg bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{latestHeading}</span>
          {latestText && (
            <>
              <span aria-hidden="true">·</span>
              <span>{latestAuthorName || 'کاربر'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatShortTime(latestUpdatedAtMs)}
              </span>
            </>
          )}
        </div>
        {latestText ? (
          <p
            dir="auto"
            className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-900"
          >
            {latestText}
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-slate-400">
            هنوز متنی در این کادر ثبت نشده است.
          </p>
        )}
      </div>

      {/* Spacious editable input box */}
      <form onSubmit={handleFormSubmit} className="mt-3">
        <label htmlFor={`${id}-textarea`} className="sr-only">
          {textareaLabel}
        </label>
        <textarea
          id={`${id}-textarea`}
          value={value}
          maxLength={MAX_TEXT_LENGTH}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={5}
          dir="auto"
          className="min-h-[132px] w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-[15px] leading-7 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />

        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="tabular-nums" dir="ltr">
              {value.length} / {MAX_TEXT_LENGTH}
            </span>
            <span>کاراکتر</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">
              ارسال سریع با{' '}
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-700" dir="ltr">
                Ctrl + Enter
              </kbd>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              disabled={!value || submitting}
              aria-label={`پاک کردن متن ${title}`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>پاک کردن</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? 'در حال ثبت...' : submitLabel}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
