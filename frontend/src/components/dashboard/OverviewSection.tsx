"use client";

import React from "react";
import { Button, Card, Separator, Skeleton } from "@heroui/react";
import { formatMobileReadable, formatPersianDate } from "@/lib/mobile";
import type { DeviceItem, SessionInfo, UserProfile } from "@/lib/types";
import {
  CpuIcon,
  KeyIcon,
  LaptopIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "../icons";

export type DashboardSection = "overview" | "devices" | "sessions" | "security";

interface OverviewSectionProps {
  user: UserProfile;
  sessions: SessionInfo[];
  devices: DeviceItem[];
  loading: boolean;
  onNavigate: (section: DashboardSection) => void;
}

export function OverviewSection({
  user,
  sessions,
  devices,
  loading,
  onNavigate,
}: OverviewSectionProps) {
  const onlineDevices = devices.filter((d) => d.status === "online").length;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border border-(--border-hairline) bg-(--surface)">
          <Card.Content className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs text-(--muted)">وضعیت احراز دو مرحله‌ای</p>
              <p className="text-lg font-bold">
                {user.twoFactorEnabled ? "فعال" : "غیرفعال"}
              </p>
              <p
                className={`text-xs font-medium ${
                  user.twoFactorEnabled
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {user.twoFactorEnabled
                  ? "حساب با رمز عبور محافظت می‌شود"
                  : "توصیه می‌شود فعال شود"}
              </p>
            </div>
            <span
              className={`p-2 rounded-lg shrink-0 ${
                user.twoFactorEnabled
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                  : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
              }`}
            >
              {user.twoFactorEnabled ? (
                <ShieldCheckIcon className="w-5 h-5" />
              ) : (
                <ShieldAlertIcon className="w-5 h-5" />
              )}
            </span>
          </Card.Content>
        </Card>

        <Card className="border border-(--border-hairline) bg-(--surface)">
          <Card.Content className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs text-(--muted)">نشست‌های فعال</p>
              {loading ? (
                <Skeleton className="h-7 w-14 rounded-md" />
              ) : (
                <p className="text-lg font-bold tabular-nums">
                  {sessions.length.toLocaleString("fa-IR")} نشست
                </p>
              )}
              <p className="text-xs text-(--muted)">متصل به حساب کاربری</p>
            </div>
            <span className="p-2 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 shrink-0">
              <LaptopIcon className="w-5 h-5" />
            </span>
          </Card.Content>
        </Card>

        <Card className="border border-(--border-hairline) bg-(--surface)">
          <Card.Content className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs text-(--muted)">دستگاه‌های ثبت‌شده</p>
              {loading ? (
                <Skeleton className="h-7 w-16 rounded-md" />
              ) : (
                <p className="text-lg font-bold tabular-nums">
                  {devices.length.toLocaleString("fa-IR")} دستگاه
                </p>
              )}
              <p className="text-xs text-(--muted) tabular-nums">
                {onlineDevices.toLocaleString("fa-IR")} آنلاین در حال حاضر
              </p>
            </div>
            <span className="p-2 rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 shrink-0">
              <CpuIcon className="w-5 h-5" />
            </span>
          </Card.Content>
        </Card>

        <Card className="border border-(--border-hairline) bg-(--surface)">
          <Card.Content className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs text-(--muted)">شماره موبایل تأییدشده</p>
              <p
                dir="ltr"
                className="text-base font-bold font-mono tabular-nums truncate"
              >
                {formatMobileReadable(user.mobile)}
              </p>
              <p className="text-xs text-(--muted)">
                نقش: {user.role === "admin" ? "مدیر سیستم" : "کاربر عادی"}
              </p>
            </div>
            <span className="p-2 rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 shrink-0">
              <SmartphoneIcon className="w-5 h-5" />
            </span>
          </Card.Content>
        </Card>
      </div>

      {/* Two-Column Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Account Details */}
        <Card className="lg:col-span-5 border border-(--border-hairline) bg-(--surface)">
          <Card.Header className="flex flex-row items-center justify-between gap-3">
            <div>
              <Card.Title className="text-base font-semibold">
                مشخصات حساب کاربری
              </Card.Title>
              <Card.Description className="text-xs text-(--muted)">
                اطلاعات هویتی دریافت‌شده از سرویس Auth
              </Card.Description>
            </div>
            <Button
              size="sm"
              variant="outline"
              onPress={() => onNavigate("security")}
              className="whitespace-nowrap shrink-0"
            >
              <KeyIcon className="w-3.5 h-3.5" />
              <span>تنظیمات امنیت</span>
            </Button>
          </Card.Header>

          <Card.Content className="pt-2">
            <div className="divide-y divide-(--border-hairline) text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-(--muted)">شناسه یکتا (UID)</span>
                <span
                  dir="ltr"
                  className="font-mono text-xs tabular-nums text-(--foreground) truncate max-w-[190px]"
                  title={user.uid}
                >
                  {user.uid}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-(--muted)">شماره موبایل</span>
                <span dir="ltr" className="font-mono tabular-nums font-medium">
                  {user.mobile}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-(--muted)">وضعیت حساب</span>
                <span
                  className={
                    user.isActive
                      ? "text-emerald-600 dark:text-emerald-400 font-medium"
                      : "text-red-600 dark:text-red-400 font-medium"
                  }
                >
                  {user.isActive ? "فعال" : "غیرفعال"}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-(--muted)">تاریخ عضویت</span>
                <span className="tabular-nums text-xs">
                  {formatPersianDate(user.createdAt)}
                </span>
              </div>
            </div>
          </Card.Content>
        </Card>

        {/* Active Sessions Preview */}
        <Card className="lg:col-span-7 border border-(--border-hairline) bg-(--surface)">
          <Card.Header className="flex flex-row items-center justify-between gap-3">
            <div>
              <Card.Title className="text-base font-semibold">
                نشست‌های اخیر
              </Card.Title>
              <Card.Description className="text-xs text-(--muted)">
                دستگاه‌ها و مرورگرهای دارای دسترسی معتبر به حساب
              </Card.Description>
            </div>
            <Button
              size="sm"
              variant="outline"
              onPress={() => onNavigate("sessions")}
              className="whitespace-nowrap shrink-0"
            >
              مدیریت نشست‌ها
            </Button>
          </Card.Header>

          <Card.Content className="pt-2">
            {loading ? (
              <div className="space-y-3 py-2">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="py-8 text-center text-sm text-(--muted)">
                هیچ نشست فعالی ثبت نشده است.
              </div>
            ) : (
              <div className="divide-y divide-(--border-hairline)">
                {sessions.slice(0, 4).map((session) => (
                  <div
                    key={session.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span className="truncate">{session.deviceName}</span>
                        {session.current && (
                          <>
                            <span aria-hidden="true" className="text-(--muted)">
                              ·
                            </span>
                            <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold whitespace-nowrap">
                              نشست فعلی
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted)">
                        <span dir="ltr" className="font-mono tabular-nums">
                          IP: {session.ip}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          آخرین فعالیت: {formatPersianDate(session.lastUsedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Separator className="my-3" />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-(--muted)">
                می‌توانید تجهیزات جدید را در بخش دستگاه‌ها ثبت یا ویرایش کنید.
              </span>
              <Button
                size="sm"
                variant="primary"
                onPress={() => onNavigate("devices")}
                className="whitespace-nowrap shrink-0"
              >
                مشاهده دستگاه‌ها
              </Button>
            </div>
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}
