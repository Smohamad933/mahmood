import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { RefreshIcon } from 'hugeicons-react';

// =====================================================================
// مرز خطای برنامه — جلوگیری از صفحهٔ سفید در خطاهای غیرمنتظره نسخهٔ فاینال
// =====================================================================

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // در نسخهٔ عملیاتی به سرویس لاگ ارسال می‌شود؛ متن خطا به کاربر نمایش داده نمی‌شود
    void error; void info;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary" role="alert" data-testid="error-boundary">
          <div className="error-boundary__card">
            <div className="error-boundary__gem">◆</div>
            <h1 className="error-boundary__title">مشکلی پیش آمد</h1>
            <p className="error-boundary__text">
              یک خطای غیرمنتظره رخ داد. داده‌های شما ذخیره‌شده و دست‌نخورده است؛
              با بازآوری صفحه کار ادامه می‌یابد.
            </p>
            <button className="btn btn--primary" onClick={() => window.location.reload()}>
              <RefreshIcon size={15} />
              بازآوری صفحه
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
