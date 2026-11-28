"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { toEnglishDigits } from "@/lib/mobile";

const OTP_PATTERN = "^[0-9۰-۹٠-٩]*$";
export const OTP_LENGTH = 6;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function validateNewPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `رمز عبور حداقل ${PASSWORD_MIN} کاراکتر باشد`;
  if (password.length > PASSWORD_MAX) return `رمز عبور حداکثر ${PASSWORD_MAX} کاراکتر باشد`;
  return null;
}

export function FormAlert({
                            message,
                            variant = "destructive",
                          }: {
  message: string | null;
  variant?: "destructive" | "warning" | "success" | "default";
}) {
  if (!message) return null;
  return (
    <Alert variant={variant} className="rounded-xl border shadow-2xs">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function Field({
                 label,
                 error,
                 description,
                 children,
               }: {
  label: string;
  error?: string | null;
  description?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const hint = error ?? description;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": hint ? hintId : undefined,
      })}
      {hint ? (
        <p
          id={hintId}
          className={
            error
              ? "text-xs sm:text-sm font-medium text-destructive"
              : "text-xs text-muted-foreground leading-relaxed"
          }
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function MobileField({
                              value,
                              onChange,
                              error,
                              disabled,
                              autoFocus,
                            }: {
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <Field label="شماره موبایل" error={error}>
      {(a11y) => (
        <Input
          {...a11y}
          dir="ltr"
          name="mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="09123456789"
          autoFocus={autoFocus}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 rounded-xl bg-background/80 px-3.5 text-left font-mono tracking-wider transition-colors focus-visible:border-primary"
        />
      )}
    </Field>
  );
}

export function PasswordField({
                                label,
                                value,
                                onChange,
                                error,
                                description,
                                autoComplete,
                                name,
                                disabled,
                                autoFocus,
                              }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  description?: string;
  autoComplete: "current-password" | "new-password";
  name: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} error={error} description={description}>
      {(a11y) => (
        <div className="relative">
          <Input
            {...a11y}
            dir="ltr"
            name={name}
            type={visible ? "text" : "password"}
            autoComplete={autoComplete}
            autoFocus={autoFocus}
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-11 rounded-xl bg-background/80 pe-11 ps-3.5 font-mono transition-colors focus-visible:border-primary"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute inset-s-1.5 top-1/2 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
            aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        </div>
      )}
    </Field>
  );
}

export function OtpField({
                           value,
                           onChange,
                           onComplete,
                           invalid,
                           disabled,
                           autoFocus,
                         }: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div dir="ltr" className="flex justify-center py-1">
      <InputOTP
        maxLength={OTP_LENGTH}
        value={value}
        pattern={OTP_PATTERN}
        inputMode="numeric"
        autoComplete="one-time-code"
        pasteTransformer={(t) => toEnglishDigits(t).replace(/\D/g, "")}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label="کد تأیید شش‌رقمی"
        onChange={(v) => onChange(toEnglishDigits(v))}
        onComplete={(v) => onComplete?.(toEnglishDigits(v))}
      >
        <InputOTPGroup className="gap-1.5 *:data-[slot=input-otp-slot]:size-11 *:data-[slot=input-otp-slot]:rounded-xl *:data-[slot=input-otp-slot]:border-border *:data-[slot=input-otp-slot]:bg-background/80 *:data-[slot=input-otp-slot]:font-mono *:data-[slot=input-otp-slot]:text-base *:data-[slot=input-otp-slot]:font-bold">
          {[0, 1, 2].map((i) => (
            <InputOTPSlot key={i} index={i} aria-invalid={invalid} />
          ))}
        </InputOTPGroup>
        <InputOTPSeparator className="text-muted-foreground/70" />
        <InputOTPGroup className="gap-1.5 *:data-[slot=input-otp-slot]:size-11 *:data-[slot=input-otp-slot]:rounded-xl *:data-[slot=input-otp-slot]:border-border *:data-[slot=input-otp-slot]:bg-background/80 *:data-[slot=input-otp-slot]:font-mono *:data-[slot=input-otp-slot]:text-base *:data-[slot=input-otp-slot]:font-bold">
          {[3, 4, 5].map((i) => (
            <InputOTPSlot key={i} index={i} aria-invalid={invalid} />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}