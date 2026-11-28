"use client";

import { User as UserIcon } from "lucide-react";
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
    <section className="flex items-center gap-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <UserIcon className="size-6" />
      </span>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="truncate text-2xl font-bold">
          {fullName || (
            <span dir="ltr" className="inline-block">
              {formatMobile(user.mobile)}
            </span>
          )}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge>{ROLE_LABEL[user.role] ?? user.role}</Badge>
          <span>عضو از {formatDate(user.createdAt)}</span>
        </div>
      </div>
    </section>
  );
}
