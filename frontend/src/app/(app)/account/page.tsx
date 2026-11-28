"use client";

import { useState } from "react";
import { ProfileHeader } from "@/components/account/profile-header";
import { SecurityCard } from "@/components/account/security-card";
import { SessionsCard } from "@/components/account/sessions-card";
import { useAuth } from "@/lib/auth-context";

export default function AccountPage() {
  const { user } = useAuth();
  const [sessionsVersion, setSessionsVersion] = useState(0);

  if (!user) return null;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <ProfileHeader user={user} />
      <SecurityCard
        user={user}
        onSessionsChanged={() => setSessionsVersion((v) => v + 1)}
      />
      <SessionsCard reloadToken={sessionsVersion} />
    </div>
  );
}
