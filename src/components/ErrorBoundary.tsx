import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'خطایی در نمایش صفحه رخ داد.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-2xl px-6 py-20 text-center">
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <h1 className="text-xl font-bold text-slate-900">
              مشکلی پیش آمد
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              ارتباط با سرویس دچار خطا شد. صفحه را دوباره بارگذاری کنید یا اگر
              از حالت ابری استفاده می‌کنید، از ورود با حساب گوگل خود مطمئن شوید.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              بارگذاری مجدد
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
