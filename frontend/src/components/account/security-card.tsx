"use client";

import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { PasswordField, validateNewPassword } from "@/components/auth/fields";
import { authedRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { errorMessage } from "@/lib/errors";
import type { User } from "@/lib/types";
import { ConfirmDialog, FormDialog } from "./dialogs";
import { toast } from "../ui/toast";

type DialogName = "enable" | "disable" | "change" | "logout-all" | null;

export function SecurityCard({
  user,
  onSessionsChanged,
}: {
  user: User;
  onSessionsChanged: () => void;
}) {
  const router = useRouter();
  const { refreshUser, signOut } = useAuth();

  const [dialog, setDialog] = useState<DialogName>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const open = (name: Exclude<DialogName, null>) => {
    setCurrent("");
    setPassword("");
    setConfirm("");
    setError(null);
    setSubmitted(false);
    setDialog(name);
  };
  const close = () => setDialog(null);

  const newPasswordError = submitted ? validateNewPassword(password) : null;
  const confirmError =
    submitted && !newPasswordError && confirm !== password
      ? "تکرار رمز عبور یکسان نیست"
      : null;

  /** اجرای یک عملیات: خطا داخل دیالوگ نشان داده می‌شود، موفقیت دیالوگ را می‌بندد. */
  const run = async (
    action: () => Promise<void>,
    successTitle: string,
    description?: string,
  ) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      close();
      toast.add({
        type: "success",
        title: successTitle,
        description: description,
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitEnable = () => {
    setSubmitted(true);
    if (validateNewPassword(password) || confirm !== password) return;
    void run(
      async () => {
        await authedRequest("/auth/two-factor/enable", {
          method: "POST",
          body: { password },
        });
        await refreshUser();
        onSessionsChanged();
      },
      "ورود دو مرحله‌ای فعال شد",
      "نشست‌های دستگاه‌های دیگر بسته شدند.",
    );
  };

  const submitDisable = () => {
    if (!current) return;
    void run(
      async () => {
        await authedRequest("/auth/two-factor/disable", {
          method: "POST",
          body: { password: current },
          passwordCheck: true,
        });
        await refreshUser();
        onSessionsChanged();
      },
      "ورود دو مرحله‌ای غیرفعال شد",
      "نشست‌های دستگاه‌های دیگر بسته شدند.",
    );
  };

  const submitChange = () => {
    setSubmitted(true);
    if (!current || validateNewPassword(password) || confirm !== password)
      return;
    void run(
      async () => {
        await authedRequest("/auth/password/change", {
          method: "POST",
          body: { currentPassword: current, newPassword: password },
          passwordCheck: true,
        });
        onSessionsChanged();
      },
      "رمز عبور تغییر کرد",
      "نشست‌های دستگاه‌های دیگر بسته شدند.",
    );
  };

  const submitLogoutAll = async () => {
    setBusy(true);
    setError(null);
    try {
      await authedRequest("/auth/logout-all", { method: "POST" });
      await signOut();
      router.replace("/login");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>امنیت حساب</CardTitle>
        <CardDescription>
          ورود فقط با کد پیامکی انجام می‌شود. برای محافظت بیشتر، رمز عبور را هم
          لازم کنید.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">ورود دو مرحله‌ای</span>
              <Badge variant={user.twoFactorEnabled ? "default" : "secondary"}>
                {user.twoFactorEnabled ? "فعال" : "غیرفعال"}
              </Badge>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              بعد از کد پیامکی، رمز عبور هم پرسیده می‌شود. با فعال‌سازی،
              نشست‌های دستگاه‌های دیگر بسته می‌شوند.
            </p>
          </div>
          <Switch
            checked={user.twoFactorEnabled}
            onCheckedChange={(on) => open(on ? "enable" : "disable")}
            aria-label="ورود دو مرحله‌ای"
          />
        </div>

        {user.twoFactorEnabled ? (
          <div className="flex items-center justify-between gap-4 border-t border-border pt-5">
            <div className="flex flex-col gap-1">
              <span className="font-medium">رمز عبور</span>
              <p className="text-sm text-muted-foreground">
                رمز فعلی را عوض کنید.
              </p>
            </div>
            <Button variant="outline" onClick={() => open("change")}>
              تغییر رمز عبور
            </Button>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-4 border-t border-border pt-5">
          <div className="flex flex-col gap-1">
            <span className="font-medium">خروج از همه‌ی دستگاه‌ها</span>
            <p className="text-sm text-muted-foreground">
              همه‌ی نشست‌ها از جمله همین دستگاه بسته می‌شوند.
            </p>
          </div>
          <Button variant="destructive" onClick={() => open("logout-all")}>
            خروج از همه
          </Button>
        </div>
      </CardContent>

      <FormDialog
        open={dialog === "enable"}
        onOpenChange={(o) => !o && close()}
        title="فعال‌سازی ورود دو مرحله‌ای"
        description="یک رمز عبور برای حساب خود انتخاب کنید. بعد از هر کد پیامکی این رمز را می‌پرسیم."
        submitLabel="فعال‌سازی"
        busy={busy}
        error={error}
        onSubmit={submitEnable}
      >
        <PasswordField
          autoFocus
          name="new-password"
          label="رمز عبور"
          autoComplete="new-password"
          description="حداقل ۸ کاراکتر"
          value={password}
          onChange={setPassword}
          error={newPasswordError}
          disabled={busy}
        />
        <PasswordField
          name="confirm-password"
          label="تکرار رمز عبور"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={confirmError}
          disabled={busy}
        />
      </FormDialog>

      <FormDialog
        open={dialog === "disable"}
        onOpenChange={(o) => !o && close()}
        title="غیرفعال‌سازی ورود دو مرحله‌ای"
        description="برای تأیید، رمز عبور فعلی را وارد کنید. رمز شما حذف می‌شود."
        submitLabel="غیرفعال‌سازی"
        busy={busy}
        error={error}
        onSubmit={submitDisable}
      >
        <PasswordField
          autoFocus
          name="current-password"
          label="رمز عبور فعلی"
          autoComplete="current-password"
          value={current}
          onChange={(v) => {
            setCurrent(v);
            if (error) setError(null);
          }}
          disabled={busy}
        />
      </FormDialog>

      <FormDialog
        open={dialog === "change"}
        onOpenChange={(o) => !o && close()}
        title="تغییر رمز عبور"
        submitLabel="ذخیره رمز جدید"
        busy={busy}
        error={error}
        onSubmit={submitChange}
      >
        <PasswordField
          autoFocus
          name="current-password"
          label="رمز عبور فعلی"
          autoComplete="current-password"
          value={current}
          onChange={(v) => {
            setCurrent(v);
            if (error) setError(null);
          }}
          disabled={busy}
        />
        <PasswordField
          name="new-password"
          label="رمز عبور جدید"
          autoComplete="new-password"
          description="حداقل ۸ کاراکتر"
          value={password}
          onChange={setPassword}
          error={newPasswordError}
          disabled={busy}
        />
        <PasswordField
          name="confirm-password"
          label="تکرار رمز عبور جدید"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={confirmError}
          disabled={busy}
        />
      </FormDialog>

      <ConfirmDialog
        open={dialog === "logout-all"}
        onOpenChange={(o) => !o && close()}
        title="از همه‌ی دستگاه‌ها خارج شوید؟"
        body="همه‌ی نشست‌های فعال شما، از جمله همین دستگاه، بسته می‌شود و باید دوباره با کد پیامکی وارد شوید."
        confirmLabel="خروج از همه"
        busy={busy}
        error={error}
        onConfirm={() => void submitLogoutAll()}
      />
    </Card>
  );
}
