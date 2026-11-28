"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { FullScreenSpinner } from "@/components/full-screen-state";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";

/** شش خانه‌ی کد تأیید؛ نماد همان چیزی که کاربر در این صفحه‌ها تجربه می‌کند. */
function CodeMotif() {
  const digits = ["۴", "۸", "۲", "۹", "", ""];
  return (
    <div dir="ltr" aria-hidden="true" className="flex gap-2.5">
      {digits.map((d, i) => (
        <div
          key={i}
          className={`grid size-14 place-items-center rounded-2xl text-2xl font-bold xl:size-16 xl:text-3xl ${
            d ? "bg-white/15" : "border-2 border-dashed border-white/35"
          }`}
        >
          {d}
        </div>
      ))}
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace("/account");
  }, [status, router]);

  if (status === "loading" || status === "authenticated") return <FullScreenSpinner />;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>

      <aside className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex xl:p-16">
        <CodeMotif />
        <div className="max-w-md">
          <h2 className="text-3xl font-bold leading-snug xl:text-4xl">
            ورود با یک کد پیامکی، بدون رمز عبور
          </h2>
          <p className="mt-4 text-lg opacity-85">
            کد شش‌رقمی به موبایل شما می‌رسد. اگر ورود دو مرحله‌ای را فعال کرده باشید،
            بعد از کد، رمز عبور هم پرسیده می‌شود.
          </p>
        </div>
      </aside>
    </div>
  );
}
