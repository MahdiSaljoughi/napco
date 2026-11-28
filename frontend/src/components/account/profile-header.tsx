"use client";

import { Calendar, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { formatMobile } from "@/lib/mobile";
import type { User, UserRole } from "@/lib/types";

const ROLE_LABEL: Record<UserRole, string> = {
  admin: "مدیر",
  operator: "اپراتور",
  user: "کاربر",
};

export function ProfileHeader({ user }: { user: User }) {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <section
      dir="rtl"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:p-6"
    >
      <div className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-2xs">
        <UserIcon className="size-7" />
        <span className="absolute -bottom-1 -start-1 size-3.5 rounded-full border-2 border-card bg-primary" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="truncate text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            {fullName || (
              <span dir="ltr" className="inline-block">
                {formatMobile(user.mobile)}
              </span>
            )}
          </h1>
          <Badge className="rounded-lg px-2.5 py-0.5 text-xs font-semibold">
            {ROLE_LABEL[user.role] ?? user.role}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
          {fullName ? (
            <span dir="ltr" className="inline-block font-mono">
              {formatMobile(user.mobile)}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5 text-primary" />
            عضو از {formatDate(user.createdAt)}
          </span>
        </div>
      </div>
    </section>
  );
}