"use client";

import { ArrowRight, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { useState, type SyntheticEvent } from "react";
import { useCountdown } from "@/hooks/use-countdown";
import { publicRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ApiError, errorMessage } from "@/lib/errors";
import {
  formatMobile,
  isValidMobile,
  normalizeMobile,
  toFaDigits,
} from "@/lib/mobile";
import type { LoginResult, OtpResponse } from "@/lib/types";
import {
  FormAlert,
  MobileField,
  OTP_LENGTH,
  OtpField,
  PasswordField,
} from "./fields";

type Step =
  | { name: "mobile" }
  | { name: "code" }
  | { name: "password"; challengeToken: string };

function mmss(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return toFaDigits(`${m}:${String(s).padStart(2, "0")}`);
}

export function LoginFlow() {
  const { signIn } = useAuth();

  const [step, setStep] = useState<Step>({ name: "mobile" });
  const [mobileInput, setMobileInput] = useState("");
  const [mobileTouched, setMobileTouched] = useState(false);
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [canSkipToCode, setCanSkipToCode] = useState(false);
  const [busy, setBusy] = useState(false);

  const resend = useCountdown(0);
  const challenge = useCountdown(0);

  const mobileError =
    mobileTouched && !isValidMobile(normalizeMobile(mobileInput))
      ? "شماره موبایل معتبر نیست؛ مثل ۰۹۱۲۳۴۵۶۷۸۹"
      : null;

  const backToMobile = (message: string | null = null) => {
    setStep({ name: "mobile" });
    setCode("");
    setPassword("");
    setDevCode(null);
    setError(message);
    setCanSkipToCode(false);
  };

  const requestCode = async (isResend = false) => {
    const normalized = normalizeMobile(mobileInput || mobile);
    if (!isValidMobile(normalized)) {
      setMobileTouched(true);
      return;
    }
    setBusy(true);
    setError(null);
    setCanSkipToCode(false);
    try {
      const res = await publicRequest<OtpResponse>("/auth/otp/request", {
        mobile: normalized,
      });
      setMobile(normalized);
      setDevCode(res.code ?? null);
      setCode("");
      resend.start(res.resendAfter);
      setStep({ name: "code" });
      if (isResend)
        toast.add({
          type: "success",
          title: "کد جدید ارسال شد",
        });
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 429 && step.name === "mobile") {
        setMobile(normalized);
        setCanSkipToCode(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const onMobileSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void requestCode(false);
  };

  const verifyCode = async (value: string) => {
    if (busy || value.length !== OTP_LENGTH) return;
    setBusy(true);
    setError(null);
    try {
      const res = await publicRequest<LoginResult>("/auth/otp/verify", {
        mobile,
        code: value,
      });
      if (res.requiresPassword) {
        challenge.start(res.expiresIn);
        setPassword("");
        setStep({ name: "password", challengeToken: res.challengeToken });
      } else {
        await signIn(res);
        return;
      }
    } catch (e) {
      setError(errorMessage(e));
      setCode("");
    }
    setBusy(false);
  };

  const onCodeSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void verifyCode(code);
  };

  const challengeExpired =
    step.name === "password" && challenge.remaining === 0;

  const onPasswordSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step.name !== "password" || busy || !password || challengeExpired)
      return;
    setBusy(true);
    setError(null);
    try {
      const res = await publicRequest<LoginResult>("/auth/password/verify", {
        challengeToken: step.challengeToken,
        password,
      });
      if (res.requiresPassword) throw new ApiError(500, "پاسخ نامعتبر از سرور");
      await signIn(res);
      return;
    } catch (err) {
      const expired =
        err instanceof ApiError &&
        (err.status === 429 ||
          (err.status === 401 && err.message.startsWith("مهلت")));
      if (expired) {
        backToMobile(errorMessage(err));
      } else {
        setError(errorMessage(err));
        setPassword("");
      }
    }
    setBusy(false);
  };

  if (step.name === "mobile") {
    return (
      <form
        noValidate
        className="flex flex-col gap-6 rounded-2xl bg-card text-card-foreground border border-border p-6 sm:p-7 shadow-sm"
        onSubmit={onMobileSubmit}
      >
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center justify-center size-11 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Smartphone className="size-5" />
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
              مرحله ۱
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            ورود یا ثبت‌نام
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود.
          </p>
        </header>

        <MobileField
          autoFocus
          value={mobileInput}
          onChange={(v) => {
            setMobileInput(v);
            setCanSkipToCode(false);
            setError(null);
          }}
          error={mobileError}
          disabled={busy}
        />

        <FormAlert message={error} />

        <div className="flex flex-col gap-2.5 pt-1">
          <Button
            type="submit"
            className="w-full py-5 rounded-xl font-bold shadow-xs"
            loading={busy}
          >
            دریافت کد
          </Button>
          {canSkipToCode ? (
            <Button
              type="button"
              variant="secondary"
              className="w-full py-4 rounded-xl"
              onClick={() => {
                setError(null);
                setCanSkipToCode(false);
                setStep({ name: "code" });
              }}
            >
              کد را دارم
            </Button>
          ) : null}
        </div>
      </form>
    );
  }

  if (step.name === "code") {
    return (
      <form
        noValidate
        className="flex flex-col gap-6 rounded-2xl bg-card text-card-foreground border border-border p-6 sm:p-7 shadow-sm"
        onSubmit={onCodeSubmit}
      >
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center justify-center size-11 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <ShieldCheck className="size-5" />
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
              مرحله ۲
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            کد تأیید را وارد کنید
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            کد شش‌رقمی به شماره{" "}
            <span
              dir="ltr"
              className="inline-block font-semibold text-foreground px-1.5 py-0.5 rounded-md bg-muted/80"
            >
              {formatMobile(mobile)}
            </span>{" "}
            پیامک شد.
          </p>
          <div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="-ms-2 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => {
                setMobileInput(mobile);
                backToMobile();
              }}
            >
              <ArrowRight className="size-4" />
              ویرایش شماره
            </Button>
          </div>
        </header>

        <div className="flex flex-col gap-3">
          <OtpField
            autoFocus
            value={code}
            onChange={(v) => {
              setCode(v);
              if (error) setError(null);
            }}
            onComplete={(v) => void verifyCode(v)}
            invalid={Boolean(error)}
            disabled={busy}
          />
          {devCode ? (
            <FormAlert
              variant="warning"
              message={`حالت توسعه: کد تأیید ${toFaDigits(devCode)} است (در production برگردانده نمی‌شود).`}
            />
          ) : null}
          <FormAlert message={error} />
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <Button
            type="submit"
            size="lg"
            className="w-full py-5 rounded-xl font-bold shadow-xs"
            loading={busy}
            disabled={code.length !== OTP_LENGTH}
          >
            ورود
          </Button>

          {resend.remaining > 0 ? (
            <p
              className="text-center text-xs sm:text-sm text-muted-foreground py-1"
              aria-live="polite"
            >
              ارسال دوباره کد تا {toFaDigits(resend.remaining)} ثانیه دیگر
            </p>
          ) : (
            <Button
              type="button"
              variant="secondary"
              className="w-full py-4 rounded-xl font-medium"
              disabled={busy}
              onClick={() => void requestCode(true)}
            >
              ارسال دوباره کد
            </Button>
          )}
        </div>
      </form>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6 rounded-2xl bg-card text-card-foreground border border-border p-6 sm:p-7 shadow-sm"
      onSubmit={onPasswordSubmit}
    >
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center justify-center size-11 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <KeyRound className="size-5" />
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
            تأیید دو مرحله‌ای
          </span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          رمز عبور را وارد کنید
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          ورود دو مرحله‌ای برای حساب شما فعال است. کد تأیید درست بود؛ حالا رمز
          عبور حسابتان را بزنید.
        </p>
      </header>

      {challengeExpired ? (
        <>
          <FormAlert
            message="مهلت ورود تمام شد. برای ادامه دوباره کد دریافت کنید."
            variant="warning"
          />
          <Button
            type="button"
            size="lg"
            className="w-full py-5 rounded-xl font-bold"
            onClick={() => {
              setMobileInput(mobile);
              backToMobile();
            }}
          >
            دریافت کد جدید
          </Button>
        </>
      ) : (
        <>
          <PasswordField
            autoFocus
            name="password"
            label="رمز عبور"
            autoComplete="current-password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (error) setError(null);
            }}
            disabled={busy}
          />

          <FormAlert message={error} />

          <div className="flex flex-col gap-3 pt-1">
            <Button
              type="submit"
              className="w-full py-5 rounded-xl font-bold shadow-xs"
              loading={busy}
              disabled={!password}
            >
              ورود
            </Button>
            <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
              <Link
                href={`/forgot-password?mobile=${encodeURIComponent(mobile)}`}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                رمز عبور را فراموش کرده‌ام
              </Link>
              <span className="text-muted-foreground font-mono" aria-live="off">
                مهلت: {mmss(challenge.remaining)}
              </span>
            </div>
          </div>
        </>
      )}
    </form>
  );
}