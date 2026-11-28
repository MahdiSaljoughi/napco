"use client";

import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FullScreenSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="در حال بارگذاری">
      <LoaderCircle className="size-8 animate-spin text-primary" />
    </div>
  );
}

export function FullScreenError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <h1 className="text-xl font-bold">ارتباط با سرور برقرار نشد</h1>
        <p className="text-muted-foreground">
          اینترنت خود را بررسی کنید یا چند لحظه بعد دوباره تلاش کنید. نشست شما حفظ شده است.
        </p>
        <Button onClick={onRetry}>تلاش دوباره</Button>
      </div>
    </div>
  );
}
