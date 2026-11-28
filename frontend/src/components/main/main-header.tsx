"use client";

import { LogIn, LogOut } from "lucide-react";
import { Brand } from "../brand";
import { ThemeToggle } from "../theme-toggle";
import { Button } from "../ui/button";
import { useAuth } from "@/lib/auth-context";
import { formatMobile } from "@/lib/mobile";
import Link from "next/link";

export const MainHeader = () => {
  const { user, signOut } = useAuth();

  return (
    <header className="border-b bg-card">
      <div className="flex items-center justify-between px-2 lg:px-10 py-2">
        <div className="flex items-center gap-x-10">
          <Brand />
          <div className="text-sm font-bold text-primary">
            <Link href="/">خانه</Link>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />

          {user ? (
            <>
              <span
                dir="ltr"
                className="hidden px-2 text-sm text-muted-foreground sm:inline"
              >
                {formatMobile(user.mobile)}
              </span>

              <Button
                className="rounded-xl p-4"
                variant="destructive"
                onClick={() => {
                  void signOut();
                }}
              >
                <LogOut className="rtl:-scale-x-100" />
                خروج
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button className="rounded-xl p-4">
                <LogIn />
                ورود
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
