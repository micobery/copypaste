import { Download } from 'lucide-react';

interface HeaderProps {
  onDownloadLog: () => void;
  entryCount: number;
}

export function Header({ onDownloadLog, entryCount }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6">
        <a
          href="#workspace"
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          هم‌نویس
        </a>

        <nav
          aria-label="ناوبری اصلی"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 sm:flex"
        >
          <a
            href="#workspace"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4"
          >
            دو کادر متن
          </a>
          <a
            href="#log-section"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4"
          >
            فایل لاگ ({entryCount})
          </a>
        </nav>

        <button
          type="button"
          onClick={onDownloadLog}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            دانلود{' '}
            <span dir="ltr" className="inline-block font-mono">
              .log
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
