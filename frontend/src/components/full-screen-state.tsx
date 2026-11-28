"use client";

import { LoaderCircle, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FullScreenSpinner() {
  return (
    <div
      dir="rtl"
      className="relative grid min-h-dvh place-items-center bg-background text-foreground font-sans overflow-hidden"
      role="status"
      aria-label="در حال بارگذاری"
    >
      <div className="absolute w-56 h-56 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="relative flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center size-14 rounded-2xl bg-card border border-border shadow-sm">
          <span className="absolute inset-0 rounded-2xl border border-primary/25 animate-ping opacity-40" />
          <LoaderCircle className="size-7 animate-spin text-primary" />
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          در حال همگام‌سازی اطلاعات...
        </span>
      </div>
    </div>
  );
}

export function FullScreenError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      dir="rtl"
      className="relative grid min-h-dvh place-items-center bg-background text-foreground font-sans px-6 overflow-hidden"
    >
      <div className="absolute w-64 h-64 rounded-full bg-destructive/10 blur-3xl pointer-events-none" />
      <div className="relative flex max-w-sm flex-col items-center gap-4 rounded-2xl bg-card border border-border p-7 text-center shadow-lg">
        <div className="flex items-center justify-center size-14 rounded-2xl bg-destructive/10 text-destructive border border-destructive/20">
          <WifiOff className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-foreground">
            ارتباط با سرور برقرار نشد
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            اینترنت خود را بررسی کنید یا چند لحظه بعد دوباره تلاش کنید. نشست شما حفظ شده است.
          </p>
        </div>
        <Button onClick={onRetry} className="mt-1 rounded-xl px-6 gap-2 font-bold">
          <RefreshCw className="size-4" />
          تلاش دوباره
        </Button>
      </div>
    </div>
  );
}