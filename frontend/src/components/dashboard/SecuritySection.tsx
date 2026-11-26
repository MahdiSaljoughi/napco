"use client";

import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Description,
  InputGroup,
  Label,
  Separator,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { api, ApiClientError } from "@/lib/api-client";
import type { UserProfile } from "@/lib/types";
import {
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  LockIcon,
  RefreshIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "../icons";

interface SecuritySectionProps {
  user: UserProfile;
  onUserUpdated: () => Promise<void>;
}

export function SecuritySection({ user, onUserUpdated }: SecuritySectionProps) {
  // Enable / Disable 2FA state
  const [twoFactorPassword, setTwoFactorPassword] = useState("");
  const [twoFactorConfirm, setTwoFactorConfirm] = useState("");
  const [showTwoFactorPass, setShowTwoFactorPass] = useState(false);
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showChangePass, setShowChangePass] = useState(false);
  const [changeBusy, setChangeBusy] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  // Token refresh test state
  const [refreshingToken, setRefreshingToken] = useState(false);
  const [lastTokenRefresh, setLastTokenRefresh] = useState<string | null>(null);

  const handleEnableTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFactorError(null);
    if (twoFactorPassword.length < 8) {
      setTwoFactorError("رمز عبور حداقل ۸ کاراکتر باشد");
      return;
    }
    if (twoFactorPassword !== twoFactorConfirm) {
      setTwoFactorError("تکرار رمز عبور مطابقت ندارد");
      return;
    }

    setTwoFactorBusy(true);
    try {
      await api.enableTwoFactor(twoFactorPassword);
      setTwoFactorPassword("");
      setTwoFactorConfirm("");
      toast.success("احراز هویت دو مرحله‌ای فعال شد و سایر نشست‌ها لغو گردیدند");
      await onUserUpdated();
    } catch (err) {
      setTwoFactorError(
        err instanceof ApiClientError
          ? err.message
          : "خطا در فعال‌سازی تأیید دو مرحله‌ای",
      );
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const handleDisableTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFactorError(null);
    if (!twoFactorPassword) {
      setTwoFactorError("برای غیرفعال‌سازی، رمز عبور فعلی را وارد کنید");
      return;
    }

    setTwoFactorBusy(true);
    try {
      await api.disableTwoFactor(twoFactorPassword);
      setTwoFactorPassword("");
      toast.success("احراز هویت دو مرحله‌ای غیرفعال شد");
      await onUserUpdated();
    } catch (err) {
      setTwoFactorError(
        err instanceof ApiClientError
          ? err.message
          : "خطا در غیرفعال‌سازی تأیید دو مرحله‌ای",
      );
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError(null);
    if (!currentPassword) {
      setChangeError("رمز عبور فعلی را وارد کنید");
      return;
    }
    if (newPassword.length < 8) {
      setChangeError("رمز عبور جدید حداقل ۸ کاراکتر باشد");
      return;
    }
    if (newPassword === currentPassword) {
      setChangeError("رمز جدید نباید با رمز فعلی یکسان باشد");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setChangeError("تکرار رمز عبور جدید مطابقت ندارد");
      return;
    }

    setChangeBusy(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success("رمز عبور تغییر کرد و سایر نشست‌ها لغو شدند");
      await onUserUpdated();
    } catch (err) {
      setChangeError(
        err instanceof ApiClientError ? err.message : "خطا در تغییر رمز عبور",
      );
    } finally {
      setChangeBusy(false);
    }
  };

  const handleManualTokenRefresh = async () => {
    setRefreshingToken(true);
    try {
      const tokens = await api.refreshSession();
      setLastTokenRefresh(
        `توکن با موفقیت چرخش یافت (اعتبار: ${tokens.expiresIn} ثانیه)`,
      );
      toast.success("Refresh Token با موفقیت چرخش یافت");
      await onUserUpdated();
    } catch (err) {
      toast.danger(
        err instanceof ApiClientError ? err.message : "خطا در تمدید توکن",
      );
    } finally {
      setRefreshingToken(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Two-Factor Authentication Card */}
        <Card className="lg:col-span-6 border border-(--border-hairline) bg-(--surface)">
          <Card.Header className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <Card.Title className="text-base font-semibold">
                احراز هویت دو مرحله‌ای (۲FA)
              </Card.Title>
              <Card.Description className="text-xs text-(--muted)">
                درخواست رمز عبور ثابت پس از تأیید کد پیامکی
              </Card.Description>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                user.twoFactorEnabled
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {user.twoFactorEnabled ? (
                <ShieldCheckIcon className="w-4 h-4" />
              ) : (
                <ShieldAlertIcon className="w-4 h-4" />
              )}
              <span>{user.twoFactorEnabled ? "فعال" : "غیرفعال"}</span>
            </span>
          </Card.Header>

          <Card.Content className="space-y-4">
            {twoFactorError && (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Description>{twoFactorError}</Alert.Description>
                </Alert.Content>
              </Alert>
            )}

            {!user.twoFactorEnabled ? (
              <form onSubmit={handleEnableTwoFactor} className="space-y-4">
                <p className="text-xs text-(--muted) leading-relaxed">
                  با تعیین یک رمز عبور (حداقل ۸ کاراکتر)، پس از هر ورود با کد پیامکی، رمز عبور نیز پرسیده می‌شود. با فعال‌سازی، سایر نشست‌های فعال لغو خواهند شد.
                </p>

                <TextField
                  fullWidth
                  value={twoFactorPassword}
                  onChange={(v) => {
                    setTwoFactorPassword(v);
                    if (twoFactorError) setTwoFactorError(null);
                  }}
                >
                  <Label className="text-sm font-medium">
                    رمز عبور دو مرحله‌ای
                  </Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <LockIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showTwoFactorPass ? "text" : "password"}
                      placeholder="حداقل ۸ کاراکتر"
                      className="text-left"
                    />
                    <InputGroup.Suffix>
                      <button
                        type="button"
                        onClick={() => setShowTwoFactorPass((s) => !s)}
                        className="p-1 text-(--muted) hover:text-(--foreground)"
                        aria-label="تغییر نمایش رمز"
                      >
                        {showTwoFactorPass ? (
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
                  value={twoFactorConfirm}
                  onChange={(v) => {
                    setTwoFactorConfirm(v);
                    if (twoFactorError) setTwoFactorError(null);
                  }}
                >
                  <Label className="text-sm font-medium">تکرار رمز عبور</Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <LockIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showTwoFactorPass ? "text" : "password"}
                      placeholder="تکرار رمز عبور"
                      className="text-left"
                    />
                  </InputGroup>
                </TextField>

                <Button
                  type="submit"
                  variant="primary"
                  isPending={twoFactorBusy}
                  isDisabled={twoFactorBusy}
                  className="whitespace-nowrap"
                >
                  {twoFactorBusy ? <Spinner size="sm" /> : null}
                  <span>فعال‌سازی ورود دو مرحله‌ای</span>
                </Button>
              </form>
            ) : (
              <form onSubmit={handleDisableTwoFactor} className="space-y-4">
                <p className="text-xs text-(--muted) leading-relaxed">
                  ورود دو مرحله‌ای برای حساب شما فعال است. برای غیرفعال کردن آن، رمز عبور فعلی را وارد کنید (سایر نشست‌ها لغو می‌شوند).
                </p>

                <TextField
                  fullWidth
                  value={twoFactorPassword}
                  onChange={(v) => {
                    setTwoFactorPassword(v);
                    if (twoFactorError) setTwoFactorError(null);
                  }}
                >
                  <Label className="text-sm font-medium">رمز عبور فعلی</Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <LockIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showTwoFactorPass ? "text" : "password"}
                      placeholder="••••••••"
                      className="text-left"
                    />
                    <InputGroup.Suffix>
                      <button
                        type="button"
                        onClick={() => setShowTwoFactorPass((s) => !s)}
                        className="p-1 text-(--muted) hover:text-(--foreground)"
                        aria-label="تغییر نمایش رمز"
                      >
                        {showTwoFactorPass ? (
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
                  variant="danger-soft"
                  isPending={twoFactorBusy}
                  isDisabled={twoFactorBusy}
                  className="whitespace-nowrap"
                >
                  {twoFactorBusy ? <Spinner size="sm" /> : null}
                  <span>غیرفعال‌سازی ورود دو مرحله‌ای</span>
                </Button>
              </form>
            )}
          </Card.Content>
        </Card>

        {/* Change Password Card */}
        <Card className="lg:col-span-6 border border-(--border-hairline) bg-(--surface)">
          <Card.Header>
            <Card.Title className="text-base font-semibold">
              تغییر رمز عبور
            </Card.Title>
            <Card.Description className="text-xs text-(--muted)">
              به‌روزرسانی رمز عبور برای حساب‌های دارای احراز دو مرحله‌ای
            </Card.Description>
          </Card.Header>

          <Card.Content className="space-y-4">
            {!user.twoFactorEnabled ? (
              <Alert status="default">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title className="text-xs font-semibold">
                    ابتدا ورود دو مرحله‌ای را فعال کنید
                  </Alert.Title>
                  <Alert.Description className="text-xs">
                    تغییر رمز عبور زمانی در دسترس است که احراز هویت دو مرحله‌ای برای حساب شما تنظیم شده باشد.
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                {changeError && (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Description>{changeError}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}

                <TextField
                  fullWidth
                  value={currentPassword}
                  onChange={(v) => {
                    setCurrentPassword(v);
                    if (changeError) setChangeError(null);
                  }}
                >
                  <Label className="text-sm font-medium">رمز عبور فعلی</Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <LockIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showChangePass ? "text" : "password"}
                      placeholder="••••••••"
                      className="text-left"
                    />
                  </InputGroup>
                </TextField>

                <TextField
                  fullWidth
                  value={newPassword}
                  onChange={(v) => {
                    setNewPassword(v);
                    if (changeError) setChangeError(null);
                  }}
                >
                  <Label className="text-sm font-medium">رمز عبور جدید</Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <KeyIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showChangePass ? "text" : "password"}
                      placeholder="حداقل ۸ کاراکتر"
                      className="text-left"
                    />
                    <InputGroup.Suffix>
                      <button
                        type="button"
                        onClick={() => setShowChangePass((s) => !s)}
                        className="p-1 text-(--muted) hover:text-(--foreground)"
                        aria-label="تغییر نمایش رمز"
                      >
                        {showChangePass ? (
                          <EyeOffIcon className="w-4 h-4" />
                        ) : (
                          <EyeIcon className="w-4 h-4" />
                        )}
                      </button>
                    </InputGroup.Suffix>
                  </InputGroup>
                  <Description className="text-xs text-(--muted)">
                    با تغییر رمز، تمام نشست‌های دیگر به‌طور خودکار لغو می‌شوند.
                  </Description>
                </TextField>

                <TextField
                  fullWidth
                  value={confirmNewPassword}
                  onChange={(v) => {
                    setConfirmNewPassword(v);
                    if (changeError) setChangeError(null);
                  }}
                >
                  <Label className="text-sm font-medium">
                    تکرار رمز عبور جدید
                  </Label>
                  <InputGroup>
                    <InputGroup.Prefix className="text-(--muted)">
                      <KeyIcon className="w-4 h-4" />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      dir="ltr"
                      type={showChangePass ? "text" : "password"}
                      placeholder="تکرار رمز عبور جدید"
                      className="text-left"
                    />
                  </InputGroup>
                </TextField>

                <Button
                  type="submit"
                  variant="primary"
                  isPending={changeBusy}
                  isDisabled={changeBusy}
                  className="whitespace-nowrap"
                >
                  {changeBusy ? <Spinner size="sm" /> : null}
                  <span>ذخیره رمز جدید</span>
                </Button>
              </form>
            )}
          </Card.Content>
        </Card>
      </div>

      {/* Token Rotation Control */}
      <Card className="border border-(--border-hairline) bg-(--surface)">
        <Card.Content className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">
              چرخش امن توکن دسترسی (Refresh Token Rotation)
            </h3>
            <p className="text-xs text-(--muted)">
              {lastTokenRefresh ??
                "درخواست دستی تمدید توکن، کلید Refresh فعلی را با نسخه جدید جایگزین می‌کند."}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            isPending={refreshingToken}
            isDisabled={refreshingToken}
            onPress={handleManualTokenRefresh}
            className="whitespace-nowrap shrink-0"
          >
            {refreshingToken ? (
              <Spinner size="sm" />
            ) : (
              <RefreshIcon className="w-4 h-4" />
            )}
            <span>تمدید و چرخش توکن</span>
          </Button>
        </Card.Content>
        <Separator />
        <Card.Footer className="px-5 py-3 text-xs text-(--muted)">
          توجه: استفاده مجدد از Refresh Token قبلی پس از چرخش، جهت امنیت تمام نشست‌های حساب را لغو می‌کند.
        </Card.Footer>
      </Card>
    </div>
  );
}
