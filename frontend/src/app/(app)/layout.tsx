"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  FullScreenError,
  FullScreenSpinner,
} from "@/components/full-screen-state";
import { useAuth } from "@/lib/auth-context";
import { MainHeader } from "@/components/main/main-header";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { status, user, retry } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  if (status === "error") return <FullScreenError onRetry={retry} />;
  if (status !== "authenticated" || !user) return <FullScreenSpinner />;

  return (
    <div className="flex min-h-dvh flex-col">
      <MainHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
