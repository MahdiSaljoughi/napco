"use client";

import { Monitor, RefreshCw, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authedRequest } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatRelative } from "@/lib/format";
import type { Session } from "@/lib/types";
import { ConfirmDialog } from "./dialogs";
import { toast } from "../ui/toast";

function DeviceIcon({ name, active }: { name: string; active?: boolean }) {
  const mobile = /Android|iOS/i.test(name);
  const Icon = mobile ? Smartphone : Monitor;
  return (
    <span
      className={`grid size-11 shrink-0 place-items-center rounded-xl border transition-colors ${
        active
          ? "border-primary/25 bg-primary/10 text-primary"
          : "border-border/80 bg-card text-muted-foreground"
      }`}
    >
      <Icon className="size-5" />
    </span>
  );
}

export function SessionsCard({ reloadToken }: { reloadToken: number }) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [confirmOthers, setConfirmOthers] = useState(false);
  const [busyOthers, setBusyOthers] = useState(false);
  const [othersError, setOthersError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const reload = () => setAttempt((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    authedRequest<Session[]>("/auth/sessions")
      .then((list) => {
        if (cancelled) return;
        setSessions(list);
        setLoadError(null);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken, attempt]);

  const revoke = async (id: string) => {
    setRevoking(id);
    try {
      await authedRequest(`/auth/sessions/${id}`, { method: "DELETE" });
      setSessions((list) => list?.filter((s) => s.id !== id) ?? null);
      toast.add({
        type: "success",
        title: "نشست بسته شد",
        description: "نشست مورد نظر با موفقیت بسته شد.",
      });
    } catch (e) {
      toast.add({
        type: "error",
        title: "بستن نشست انجام نشد",
        description: errorMessage(e),
      });
      reload();
    } finally {
      setRevoking(null);
    }
  };

  const revokeOthers = async () => {
    setBusyOthers(true);
    setOthersError(null);
    try {
      await authedRequest("/auth/sessions/revoke-others", { method: "POST" });
      setSessions((list) => list?.filter((s) => s.current) ?? null);
      setConfirmOthers(false);
      toast.add({
        type: "success",
        title: "از دستگاه‌های دیگر خارج شدید",
      });
    } catch (e) {
      setOthersError(errorMessage(e));
    } finally {
      setBusyOthers(false);
    }
  };

  const others = sessions?.filter((s) => !s.current).length ?? 0;

  return (
    <Card
      dir="rtl"
      className="rounded-2xl border-border bg-card text-card-foreground shadow-xs"
    >
      <CardHeader className="flex-row items-start justify-between gap-4 border-b border-border/70 pb-5">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="text-lg font-extrabold text-foreground">
            دستگاه‌های وارد شده
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground leading-relaxed">
            اگر دستگاهی را نمی‌شناسید، همان را ببندید و رمز عبور حساب را عوض
            کنید.
          </CardDescription>
        </div>
        {others > 0 ? (
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 rounded-xl bg-background/70 px-3.5 font-semibold"
            onClick={() => {
              setOthersError(null);
              setConfirmOthers(true);
            }}
          >
            خروج از بقیه
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="pt-5">
        {loadError ? (
          <Alert variant="destructive" className="rounded-xl">
            <AlertTitle className="font-bold">
              فهرست نشست‌ها بارگذاری نشد
            </AlertTitle>
            <AlertDescription className="mt-1">{loadError}</AlertDescription>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-fit gap-1.5 rounded-xl bg-background/80"
              onClick={reload}
            >
              <RefreshCw className="size-3.5" />
              تلاش دوباره
            </Button>
          </Alert>
        ) : sessions === null ? (
          <ul
            className="flex flex-col gap-3"
            aria-busy="true"
            aria-label="در حال بارگذاری نشست‌ها"
          >
            {[0, 1].map((i) => (
              <li
                key={i}
                className="flex items-center gap-3.5 rounded-xl border border-border/60 bg-muted/25 p-3.5"
              >
                <Skeleton className="size-11 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-40 rounded-md" />
                  <Skeleton className="h-3 w-56 rounded-md" />
                </div>
              </li>
            ))}
          </ul>
        ) : sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center text-sm text-muted-foreground">
            نشست فعالی پیدا نشد.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {sessions.map((s) => (
              <li
                key={s.id}
                className={`flex items-center gap-3.5 rounded-xl border p-3.5 transition-colors ${
                  s.current
                    ? "border-primary/25 bg-primary/5"
                    : "border-border/80 bg-muted/35 hover:border-border"
                }`}
              >
                <DeviceIcon name={s.deviceName} active={s.current} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-bold text-foreground">
                      {s.deviceName}
                    </span>
                    {s.current ? (
                      <Badge
                        variant="default"
                        className="rounded-lg px-2 py-0.5 text-xs font-semibold"
                      >
                        این دستگاه
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    آخرین فعالیت {formatRelative(s.lastUsedAt)}
                    <span className="mx-1.5">•</span>
                    <span
                      dir="ltr"
                      className="inline-block font-mono text-xs text-foreground/80"
                    >
                      {s.ip}
                    </span>
                  </p>
                </div>
                {!s.current ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="rounded-xl px-3.5 font-semibold"
                    loading={revoking === s.id}
                    onClick={() => void revoke(s.id)}
                  >
                    بستن
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmOthers}
        onOpenChange={setConfirmOthers}
        title="از دستگاه‌های دیگر خارج شوید؟"
        body="همه‌ی نشست‌ها به‌جز همین دستگاه بسته می‌شود."
        confirmLabel="خروج از بقیه"
        busy={busyOthers}
        error={othersError}
        onConfirm={() => void revokeOthers()}
      />
    </Card>
  );
}