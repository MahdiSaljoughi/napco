"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import { useCountdown } from "@/hooks/use-countdown";
import { publicRequest } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatMobile, isValidMobile, normalizeMobile, toFaDigits } from "@/lib/mobile";
import type { OtpResponse } from "@/lib/types";
import {
  FormAlert,
  MobileField,
  OTP_LENGTH,
  OtpField,
  PasswordField,
  validateNewPassword,
} from "./fields";

export function ForgotFlow() {
  const router = useRouter();
  const params = useSearchParams();

  const [step, setStep] = useState<"mobile" | "reset">("mobile");
  const [mobileInput, setMobileInput] = useState(params.get("mobile") ?? "");
  const [mobileTouched, setMobileTouched] = useState(false);
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const resend = useCountdown(0);

  const mobileError =
    mobileTouched && !isValidMobile(normalizeMobile(mobileInput))
      ? "شماره موبایل معتبر نیست؛ مثل ۰۹۱۲۳۴۵۶۷۸۹"
      : null;

  const passwordError = submitted ? validateNewPassword(password) : null;
  const confirmError =
    submitted && !passwordError && confirm !== password ? "تکرار رمز عبور یکسان نیست" : null;

  const requestCode = async (isResend = false) => {
    const normalized = normalizeMobile(mobileInput || mobile);
    if (!isValidMobile(normalized)) {
      setMobileTouched(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await publicRequest<OtpResponse>("/auth/password/forgot", {
        mobile: normalized,
      });
      setMobile(normalized);
      resend.start(res.resendAfter);
      setCode("");
      setStep("reset");
      if (isResend) toast.success("درخواست ارسال کد ثبت شد");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const onMobileSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void requestCode(false);
  };

  const onResetSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    if (code.length !== OTP_LENGTH) {
      setError("کد تأیید را کامل وارد کنید");
      return;
    }
    if (validateNewPassword(password) || confirm !== password) return;

    setBusy(true);
    try {
      await publicRequest<void>("/auth/password/reset", {
        mobile,
        code,
        newPassword: password,
      });
      toast.success("رمز عبور تغییر کرد", {
        description: "همه‌ی نشست‌های قبلی بسته شدند. دوباره وارد شوید.",
      });
      router.replace("/login");
    } catch (err) {
      setError(errorMessage(err));
      setCode("");
      setBusy(false);
    }
  };

  if (step === "mobile") {
    return (
      <form noValidate className="flex flex-col gap-6" onSubmit={onMobileSubmit}>
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">بازیابی رمز عبور</h1>
          <p className="text-muted-foreground">
            این گزینه برای حساب‌هایی است که ورود دو مرحله‌ای دارند. کد تأیید را به موبایل شما می‌فرستیم.
          </p>
        </header>

        <MobileField
          autoFocus
          value={mobileInput}
          onChange={(v) => {
            setMobileInput(v);
            setError(null);
          }}
          error={mobileError}
          disabled={busy}
        />

        <FormAlert message={error} />

        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            دریافت کد
          </Button>
          <Link
            href="/login"
            className="py-2 text-center text-sm text-primary underline-offset-4 hover:underline"
          >
            بازگشت به ورود
          </Link>
        </div>
      </form>
    );
  }

  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={onResetSubmit}>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">رمز عبور جدید</h1>
        <p className="text-muted-foreground">
          اگر برای{" "}
          <span dir="ltr" className="inline-block font-medium text-foreground">
            {formatMobile(mobile)}
          </span>{" "}
          رمز عبور فعال باشد، کد تأیید پیامک می‌شود. اگر پیامکی نرسید، شماره را بررسی کنید.
        </p>
        <div>
          <Button
            size="sm"
            variant="ghost"
            className="-ms-2"
            onClick={() => {
              setMobileInput(mobile);
              setStep("mobile");
              setError(null);
            }}
          >
            <ArrowRight className="size-4" />
            ویرایش شماره
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-4">
        <OtpField
          autoFocus
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(null);
          }}
          invalid={submitted && code.length !== OTP_LENGTH}
          disabled={busy}
        />
        <PasswordField
          name="new-password"
          label="رمز عبور جدید"
          autoComplete="new-password"
          description="حداقل ۸ کاراکتر"
          value={password}
          onChange={setPassword}
          error={passwordError}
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
      </div>

      <FormAlert message={error} />

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          تغییر رمز عبور
        </Button>
        {resend.remaining > 0 ? (
          <p className="text-center text-sm text-muted-foreground" aria-live="polite">
            ارسال دوباره کد تا {toFaDigits(resend.remaining)} ثانیه دیگر
          </p>
        ) : (
          <Button variant="secondary" className="w-full" disabled={busy} onClick={() => void requestCode(true)}>
            ارسال دوباره کد
          </Button>
        )}
      </div>
    </form>
  );
}
