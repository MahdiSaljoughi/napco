"use client";

import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Description,
  FieldError,
  Input,
  InputGroup,
  InputOTP,
  Label,
  REGEXP_ONLY_DIGITS,
  Separator,
  Spinner,
  Tabs,
  TextField,
  toast,
} from "@heroui/react";
import { api, ApiClientError, setStoredTokens } from "@/lib/api-client";
import {
  formatMobileReadable,
  formatSecondsClock,
  isValidIranMobile,
  normalizeIranMobile,
  toEnglishDigits,
} from "@/lib/mobile";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  LockIcon,
  MoonIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SunIcon,
} from "../icons";

interface AuthPortalProps {
  onAuthenticated: () => Promise<void> | void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

type LoginStep = "mobile" | "otp" | "password";
type ResetStep = "request" | "confirm";

export function AuthPortal({
  onAuthenticated,
  theme,
  onToggleTheme,
}: AuthPortalProps) {
  const [activeTab, setActiveTab] = useState<"login" | "reset">("login");

  // Login flow state
  const [loginStep, setLoginStep] = useState<LoginStep>("mobile");
  const [mobile, setMobile] = useState("");
  const [normalizedMobile, setNormalizedMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [challengeToken, setChallengeToken] = useState("");
  const [challengeTimer, setChallengeTimer] = useState(0);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Reset password flow state
  const [resetStep, setResetStep] = useState<ResetStep>("request");
  const [resetMobile, setResetMobile] = useState("");
  const [resetNormalizedMobile, setResetNormalizedMobile] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetDevCode, setResetDevCode] = useState<string | null>(null);
  const [resetResendTimer, setResetResendTimer] = useState(0);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  useEffect(() => {
    if (challengeTimer <= 0) return;
    const id = window.setInterval(() => {
      setChallengeTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [challengeTimer]);

  useEffect(() => {
    if (resetResendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResetResendTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resetResendTimer]);

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const clean = normalizeIranMobile(mobile);
    if (!isValidIranMobile(clean)) {
      setError("شماره موبایل معتبر نیست (مثال: 09123456789)");
      return;
    }

    setLoading(true);
    try {
      const res = await api.requestOtp(clean);
      setNormalizedMobile(clean);
      setDevCode(res.code ?? null);
      setResendTimer(res.resendAfter);
      setOtp("");
      setLoginStep("otp");
      toast.success("کد تأیید ارسال شد");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "خطا در ارسال کد تأیید",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const cleanCode = toEnglishDigits(otp);
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("کد تأیید باید ۶ رقم باشد");
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyOtp(normalizedMobile, cleanCode);
      if (res.requiresPassword) {
        setChallengeToken(res.challengeToken);
        setChallengeTimer(res.expiresIn);
        setPassword("");
        setLoginStep("password");
        toast.info("حساب شما دارای رمز عبور دو مرحله‌ای است");
        return;
      }

      setStoredTokens(res);
      toast.success("ورود با موفقیت انجام شد");
      await onAuthenticated();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "کد وارد شده صحیح نیست",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPassword = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (!password) {
      setError("لطفاً رمز عبور خود را وارد کنید");
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyPassword(challengeToken, password);
      if (!res.requiresPassword) {
        setStoredTokens(res);
        toast.success("احراز هویت دو مرحله‌ای با موفقیت تأیید شد");
        await onAuthenticated();
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "رمز عبور صحیح نیست",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const clean = normalizeIranMobile(resetMobile);
    if (!isValidIranMobile(clean)) {
      setError("شماره موبایل معتبر نیست");
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPassword(clean);
      setResetNormalizedMobile(clean);
      setResetDevCode(res.code ?? null);
      setResetResendTimer(res.resendAfter);
      setResetOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setResetStep("confirm");
      toast.success("در صورت واجد شرایط بودن حساب، کد بازیابی ارسال شد");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "خطا در درخواست بازیابی",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const cleanCode = toEnglishDigits(resetOtp);
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("کد باید ۶ رقم باشد");
      return;
    }
    if (newPassword.length < 8) {
      setError("رمز عبور حداقل ۸ کاراکتر باشد");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("تکرار رمز عبور جدید مطابقت ندارد");
      return;
    }

    setLoading(true);
    try {
      await api.resetPassword(resetNormalizedMobile, cleanCode, newPassword);
      toast.success("رمز عبور جدید با موفقیت ثبت شد. اکنون وارد شوید.");
      setActiveTab("login");
      setLoginStep("mobile");
      setMobile(resetNormalizedMobile);
      setResetStep("request");
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "خطا در تغییر رمز عبور",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (key: React.Key) => {
    setError(null);
    setActiveTab(String(key) as "login" | "reset");
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--canvas)">
      {/* Top Bar Contract: Brand — Clean single action */}
      <header className="h-14 border-b border-(--border-hairline) bg-(--surface)">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white">
              <ShieldCheckIcon className="w-4 h-4" />
            </span>
            <span className="text-base font-bold tracking-tight">ناپکو</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            aria-label={theme === "dark" ? "حالت روشن" : "حالت تاریک"}
            onPress={onToggleTheme}
            className="shrink-0"
          >
            {theme === "dark" ? (
              <SunIcon className="w-4 h-4" />
            ) : (
              <MoonIcon className="w-4 h-4" />
            )}
          </Button>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Auth Interactive Card */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <Card className="border border-(--border-hairline) bg-(--surface) shadow-xs">
              <Card.Header className="pb-2">
                <Card.Title className="text-xl font-bold">
                  {activeTab === "login"
                    ? "ورود به پنل کاربری"
                    : "بازیابی رمز عبور دو مرحله‌ای"}
                </Card.Title>
                <Card.Description className="text-sm text-(--muted)">
                  {activeTab === "login"
                    ? "با شماره موبایل و کد یکبارمصرف وارد حساب خود شوید."
                    : "برای حساب‌هایی که ورود دو مرحله‌ای را فعال کرده‌اند."}
                </Card.Description>
              </Card.Header>

              <Card.Content className="pt-4">
                <Tabs
                  selectedKey={activeTab}
                  onSelectionChange={handleTabChange}
                  className="w-full"
                >
                  <Tabs.ListContainer className="mb-5">
                    <Tabs.List aria-label="حالت احراز هویت" className="w-full grid grid-cols-2">
                      <Tabs.Tab id="login" className="whitespace-nowrap">
                        ورود / ثبت‌نام
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab id="reset" className="whitespace-nowrap">
                        بازیابی رمز عبور
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>

                  {error && (
                    <Alert status="danger" className="mb-4">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Description>{error}</Alert.Description>
                      </Alert.Content>
                    </Alert>
                  )}

                  {/* TAB 1: LOGIN */}
                  <Tabs.Panel id="login">
                    {loginStep === "mobile" && (
                      <form onSubmit={handleRequestOtp} className="space-y-4">
                        <TextField
                          fullWidth
                          isInvalid={Boolean(error)}
                          value={mobile}
                          onChange={(val) => {
                            setMobile(val);
                            if (error) setError(null);
                          }}
                        >
                          <Label className="text-sm font-medium">
                            شماره موبایل
                          </Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-(--muted)">
                              <SmartphoneIcon className="w-4 h-4" />
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              dir="ltr"
                              inputMode="tel"
                              autoComplete="tel"
                              placeholder="09123456789"
                              className="text-left font-mono tabular-nums"
                            />
                          </InputGroup>
                          <Description className="text-xs text-(--muted)">
                            پشتیبانی از پیش‌شماره‌های ایران (09، +98 و ارقام فارسی)
                          </Description>
                          <FieldError />
                        </TextField>

                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          isPending={loading}
                          isDisabled={loading || !mobile.trim()}
                          className="h-11 font-medium"
                        >
                          {loading ? <Spinner size="sm" /> : null}
                          <span>دریافت کد تأیید</span>
                        </Button>
                      </form>
                    )}

                    {loginStep === "otp" && (
                      <form onSubmit={handleVerifyOtp} className="space-y-5">
                        <div className="flex items-center justify-between gap-2 text-sm text-(--muted)">
                          <span>
                            کد ۶ رقمی به{" "}
                            <strong
                              dir="ltr"
                              className="font-mono tabular-nums text-(--foreground) inline-block"
                            >
                              {formatMobileReadable(normalizedMobile)}
                            </strong>{" "}
                            ارسال شد
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onPress={() => {
                              setLoginStep("mobile");
                              setError(null);
                              setDevCode(null);
                            }}
                            className="whitespace-nowrap shrink-0 text-xs"
                          >
                            ویرایش شماره
                          </Button>
                        </div>

                        {devCode && (
                          <Alert status="accent">
                            <Alert.Indicator />
                            <Alert.Content className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 w-full">
                              <div>
                                <Alert.Title className="text-xs font-semibold">
                                  کد تأیید محیط توسعه (Dev)
                                </Alert.Title>
                                <Alert.Description className="font-mono tabular-nums text-sm tracking-widest mt-0.5">
                                  {devCode}
                                </Alert.Description>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onPress={() => {
                                  setOtp(devCode);
                                  setError(null);
                                }}
                                className="whitespace-nowrap shrink-0"
                              >
                                <CopyIcon className="w-3.5 h-3.5" />
                                <span>درج خودکار</span>
                              </Button>
                            </Alert.Content>
                          </Alert>
                        )}

                        <div className="space-y-2">
                          <Label className="text-sm font-medium block text-center">
                            کد تأیید ۶ رقمی
                          </Label>
                          <div dir="ltr" className="flex justify-center py-1">
                            <InputOTP
                              maxLength={6}
                              pattern={REGEXP_ONLY_DIGITS}
                              value={otp}
                              onChange={(val) => {
                                setOtp(toEnglishDigits(val));
                                if (error) setError(null);
                              }}
                              isInvalid={Boolean(error)}
                              isDisabled={loading}
                            >
                              <InputOTP.Group>
                                <InputOTP.Slot index={0} />
                                <InputOTP.Slot index={1} />
                                <InputOTP.Slot index={2} />
                              </InputOTP.Group>
                              <InputOTP.Separator />
                              <InputOTP.Group>
                                <InputOTP.Slot index={3} />
                                <InputOTP.Slot index={4} />
                                <InputOTP.Slot index={5} />
                              </InputOTP.Group>
                            </InputOTP>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-(--muted)">
                          <span>
                            {resendTimer > 0
                              ? "زمان باقی‌مانده تا ارسال مجدد:"
                              : "کدی دریافت نکردید؟"}
                          </span>
                          {resendTimer > 0 ? (
                            <span
                              dir="ltr"
                              className="font-mono tabular-nums font-medium text-(--foreground)"
                            >
                              {formatSecondsClock(resendTimer)}
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              isDisabled={loading}
                              onPress={() => handleRequestOtp()}
                              className="h-7 px-2 text-xs"
                            >
                              ارسال مجدد کد
                            </Button>
                          )}
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          isPending={loading}
                          isDisabled={loading || otp.length < 6}
                          className="h-11 font-medium"
                        >
                          {loading ? <Spinner size="sm" /> : null}
                          <span>تأیید و ادامه</span>
                        </Button>
                      </form>
                    )}

                    {loginStep === "password" && (
                      <form onSubmit={handleVerifyPassword} className="space-y-4">
                        <Alert status="warning">
                          <Alert.Indicator />
                          <Alert.Content>
                            <Alert.Title className="text-xs font-semibold">
                              تأیید دو مرحله‌ای فعال است
                            </Alert.Title>
                            <Alert.Description className="text-xs">
                              برای تکمیل ورود، رمز عبور خود را وارد کنید (مهلت:{" "}
                              <span dir="ltr" className="font-mono tabular-nums">
                                {formatSecondsClock(challengeTimer)}
                              </span>
                              ).
                            </Alert.Description>
                          </Alert.Content>
                        </Alert>

                        <TextField
                          fullWidth
                          isInvalid={Boolean(error)}
                          value={password}
                          onChange={(val) => {
                            setPassword(val);
                            if (error) setError(null);
                          }}
                        >
                          <Label className="text-sm font-medium">رمز عبور</Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-(--muted)">
                              <LockIcon className="w-4 h-4" />
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              dir="ltr"
                              type={showPassword ? "text" : "password"}
                              autoComplete="current-password"
                              placeholder="••••••••"
                              className="text-left"
                            />
                            <InputGroup.Suffix>
                              <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                className="p-1 text-(--muted) hover:text-(--foreground) transition-colors"
                                aria-label={
                                  showPassword ? "مخفی کردن رمز" : "نمایش رمز"
                                }
                              >
                                {showPassword ? (
                                  <EyeOffIcon className="w-4 h-4" />
                                ) : (
                                  <EyeIcon className="w-4 h-4" />
                                )}
                              </button>
                            </InputGroup.Suffix>
                          </InputGroup>
                        </TextField>

                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          isPending={loading}
                          isDisabled={loading || !password}
                          className="h-11 font-medium"
                        >
                          {loading ? <Spinner size="sm" /> : null}
                          <span>ورود به حساب</span>
                        </Button>

                        <div className="flex items-center justify-between pt-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onPress={() => {
                              setLoginStep("mobile");
                              setError(null);
                            }}
                          >
                            <ArrowRightIcon className="w-4 h-4" />
                            <span>بازگشت</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onPress={() => {
                              setResetMobile(normalizedMobile);
                              setActiveTab("reset");
                              setResetStep("request");
                              setError(null);
                            }}
                          >
                            فراموشی رمز عبور
                          </Button>
                        </div>
                      </form>
                    )}
                  </Tabs.Panel>

                  {/* TAB 2: RESET PASSWORD */}
                  <Tabs.Panel id="reset">
                    {resetStep === "request" ? (
                      <form onSubmit={handleRequestResetOtp} className="space-y-4">
                        <TextField
                          fullWidth
                          value={resetMobile}
                          onChange={(val) => {
                            setResetMobile(val);
                            if (error) setError(null);
                          }}
                        >
                          <Label className="text-sm font-medium">
                            شماره موبایل حساب
                          </Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-(--muted)">
                              <SmartphoneIcon className="w-4 h-4" />
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              dir="ltr"
                              inputMode="tel"
                              placeholder="09123456789"
                              className="text-left font-mono tabular-nums"
                            />
                          </InputGroup>
                          <Description className="text-xs text-(--muted)">
                            کد بازیابی فقط برای حساب‌های دارای احراز هویت دو مرحله‌ای ارسال می‌شود.
                          </Description>
                        </TextField>

                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          isPending={loading}
                          isDisabled={loading || !resetMobile.trim()}
                          className="h-11 font-medium"
                        >
                          {loading ? <Spinner size="sm" /> : null}
                          <span>ارسال کد بازیابی</span>
                        </Button>
                      </form>
                    ) : (
                      <form onSubmit={handleConfirmReset} className="space-y-4">
                        <div className="flex items-center justify-between text-xs text-(--muted)">
                          <span>
                            شماره:{" "}
                            <span dir="ltr" className="font-mono tabular-nums">
                              {formatMobileReadable(resetNormalizedMobile)}
                            </span>
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onPress={() => {
                              setResetStep("request");
                              setError(null);
                            }}
                            className="h-7 text-xs"
                          >
                            تغییر شماره
                          </Button>
                        </div>

                        {resetDevCode && (
                          <Alert status="accent">
                            <Alert.Indicator />
                            <Alert.Content className="flex items-center justify-between gap-2 w-full">
                              <div>
                                <Alert.Title className="text-xs font-semibold">
                                  کد بازیابی محیط توسعه
                                </Alert.Title>
                                <Alert.Description className="font-mono tabular-nums text-sm tracking-widest">
                                  {resetDevCode}
                                </Alert.Description>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onPress={() => setResetOtp(resetDevCode)}
                              >
                                درج کد
                              </Button>
                            </Alert.Content>
                          </Alert>
                        )}

                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium block text-center">
                            کد بازیابی ۶ رقمی
                          </Label>
                          <div dir="ltr" className="flex justify-center">
                            <InputOTP
                              maxLength={6}
                              pattern={REGEXP_ONLY_DIGITS}
                              value={resetOtp}
                              onChange={(v) => setResetOtp(toEnglishDigits(v))}
                              isDisabled={loading}
                            >
                              <InputOTP.Group>
                                <InputOTP.Slot index={0} />
                                <InputOTP.Slot index={1} />
                                <InputOTP.Slot index={2} />
                              </InputOTP.Group>
                              <InputOTP.Separator />
                              <InputOTP.Group>
                                <InputOTP.Slot index={3} />
                                <InputOTP.Slot index={4} />
                                <InputOTP.Slot index={5} />
                              </InputOTP.Group>
                            </InputOTP>
                          </div>
                        </div>

                        <TextField
                          fullWidth
                          value={newPassword}
                          onChange={setNewPassword}
                        >
                          <Label className="text-sm font-medium">
                            رمز عبور جدید
                          </Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-(--muted)">
                              <KeyIcon className="w-4 h-4" />
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              dir="ltr"
                              type={showResetPassword ? "text" : "password"}
                              placeholder="حداقل ۸ کاراکتر"
                              className="text-left"
                            />
                            <InputGroup.Suffix>
                              <button
                                type="button"
                                onClick={() =>
                                  setShowResetPassword((prev) => !prev)
                                }
                                className="p-1 text-(--muted) hover:text-(--foreground)"
                                aria-label="تغییر نمایش رمز"
                              >
                                {showResetPassword ? (
                                  <EyeOffIcon className="w-4 h-4" />
                                ) : (
                                  <EyeIcon className="w-4 h-4" />
                                )}
                              </button>
                            </InputGroup.Suffix>
                          </InputGroup>
                        </TextField>

                        <TextField
                          fullWidth
                          value={confirmNewPassword}
                          onChange={setConfirmNewPassword}
                        >
                          <Label className="text-sm font-medium">
                            تکرار رمز عبور جدید
                          </Label>
                          <Input
                            dir="ltr"
                            type={showResetPassword ? "text" : "password"}
                            placeholder="تکرار رمز عبور"
                            className="text-left"
                          />
                        </TextField>

                        <div className="flex items-center justify-between text-xs text-(--muted)">
                          <span>ارسال مجدد:</span>
                          {resetResendTimer > 0 ? (
                            <span dir="ltr" className="font-mono tabular-nums">
                              {formatSecondsClock(resetResendTimer)}
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onPress={() => handleRequestResetOtp()}
                              className="h-7 px-2 text-xs"
                            >
                              ارسال مجدد
                            </Button>
                          )}
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          isPending={loading}
                          isDisabled={
                            loading ||
                            resetOtp.length < 6 ||
                            newPassword.length < 8
                          }
                          className="h-11 font-medium"
                        >
                          {loading ? <Spinner size="sm" /> : null}
                          <span>ثبت رمز عبور جدید</span>
                        </Button>
                      </form>
                    )}
                  </Tabs.Panel>
                </Tabs>
              </Card.Content>
            </Card>
          </div>

          {/* Architectural Brand & Security Overview Panel */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-(--border-hairline) bg-(--surface) p-6 sm:p-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                زیرساخت احراز هویت و کنترل تجهیزات ناپکو
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold leading-snug text-balance">
                مدیریت یکپارچه دسترسی، نشست‌های فعال و دستگاه‌ها
              </h1>
              <p className="text-sm leading-relaxed text-(--muted)">
                ورود سریع با پیامک تأیید، لایه محافظتی رمز عبور دو مرحله‌ای و پایش آنی نشست‌های متصل از یک کنسول متمرکز.
              </p>
            </div>

            <Separator className="my-6" />

            <div className="divide-y divide-(--border-hairline)">
              <div className="py-3.5 flex items-start gap-3">
                <span className="mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckIcon className="w-4 h-4" />
                </span>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold">
                    ورود پیامکی با کد یکبارمصرف
                  </h2>
                  <p className="text-xs text-(--muted)">
                    محدودسازی نرخ ارسال، زمان‌سنج ارسال مجدد و تطبیق خودکار شماره موبایل‌های ایران.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3">
                <span className="mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckIcon className="w-4 h-4" />
                </span>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold">
                    احراز هویت دو مرحله‌ای و مدیریت نشست‌ها
                  </h2>
                  <p className="text-xs text-(--muted)">
                    چرخش امن Refresh Token، تشخیص استفاده مجدد توکن و امکان لغو آنی هر دستگاه.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3">
                <span className="mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckIcon className="w-4 h-4" />
                </span>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold">
                    ثبت و پایش دستگاه‌های متصل
                  </h2>
                  <p className="text-xs text-(--muted)">
                    مدیریت کامل کنترلرها، درگاه‌ها و سنسورها با فیلتر وضعیت و شماره سریال.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
