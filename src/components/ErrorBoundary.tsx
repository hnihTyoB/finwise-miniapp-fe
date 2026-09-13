import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary caught an error]:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-clay-bg flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-clay bg-clay-expense/15 text-clay-expense flex items-center justify-center shadow-clay-pressed text-2xl font-bold font-baloo">
              !
            </div>
            <div>
              <h2 className="clay-title-h2">Đã xảy ra lỗi</h2>
              <p className="clay-caption mt-1.5 text-clay-text-muted">
                {this.state.error?.message || "Ứng dụng gặp sự cố không mong muốn. Vui lòng tải lại hoặc quay về trang chủ."}
              </p>
            </div>
            <div className="flex gap-3 mt-2 w-full">
              <Button
                variant="secondary"
                fullWidth
                onClick={() => window.location.reload()}
              >
                Tải lại
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={this.handleReset}
              >
                Về trang chủ
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
