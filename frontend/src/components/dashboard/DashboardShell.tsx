"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Avatar, Button, Separator, toast } from "@heroui/react";
import { api, ApiClientError } from "@/lib/api-client";
import { formatMobileReadable } from "@/lib/mobile";
import type { DeviceItem, SessionInfo, UserProfile } from "@/lib/types";
import {
  CloseIcon,
  CpuIcon,
  KeyIcon,
  LaptopIcon,
  LayoutGridIcon,
  LogOutIcon,
  MenuIcon,
  MoonIcon,
  ShieldCheckIcon,
  SunIcon,
} from "../icons";
import { DevicesSection } from "./DevicesSection";
import { type DashboardSection, OverviewSection } from "./OverviewSection";
import { SecuritySection } from "./SecuritySection";
import { SessionsSection } from "./SessionsSection";

interface DashboardShellProps {
  user: UserProfile;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onRefreshUser: () => Promise<void>;
  onLoggedOut: () => void;
}

const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "overview",
    label: "نمای کلی",
    subtitle: "خلاصه وضعیت حساب و نشست‌ها",
    icon: LayoutGridIcon,
  },
  {
    id: "devices",
    label: "دستگاه‌ها",
    subtitle: "مدیریت و پایش سخت‌افزارهای متصل",
    icon: CpuIcon,
  },
  {
    id: "sessions",
    label: "نشست‌های فعال",
    subtitle: "کنترل مرورگرها و دستگاه‌های واردشده",
    icon: LaptopIcon,
  },
  {
    id: "security",
    label: "امنیت و رمز عبور",
    subtitle: "احراز دو مرحله‌ای و تغییر رمز عبور",
    icon: KeyIcon,
  },
];

export function DashboardShell({
  user,
  theme,
  onToggleTheme,
  onRefreshUser,
  onLoggedOut,
}: DashboardShellProps) {
  const [section, setSection] = useState<DashboardSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [sessionsRes, devicesRes] = await Promise.all([
        api.listSessions(),
        api.listDevices(),
      ]);
      setSessions(sessionsRes);
      setDevices(devicesRes);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onLoggedOut();
        return;
      }
      toast.danger(
        err instanceof ApiClientError
          ? err.message
          : "خطا در دریافت اطلاعات پنل",
      );
    } finally {
      setDataLoading(false);
    }
  }, [onLoggedOut]);

  useEffect(() => {
    let active = true;
    Promise.all([api.listSessions(), api.listDevices()])
      .then(([sessionsRes, devicesRes]) => {
        if (!active) return;
        setSessions(sessionsRes);
        setDevices(devicesRes);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          onLoggedOut();
          return;
        }
        toast.danger(
          err instanceof ApiClientError
            ? err.message
            : "خطا در دریافت اطلاعات پنل",
        );
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onLoggedOut]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await api.logout();
      toast.success("با موفقیت خارج شدید");
      onLoggedOut();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleNavigate = (next: DashboardSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  const currentNav =
    NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];

  const userInitial = user.mobile.slice(-2);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center justify-between border-b border-(--border-hairline)">
        <div className="flex items-center gap-2.5 whitespace-nowrap">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white">
            <ShieldCheckIcon className="w-4 h-4" />
          </span>
          <span className="text-base font-bold tracking-tight">ناپکو</span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-(--muted) hover:text-(--foreground)"
          aria-label="بستن منو"
        >
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="منوی اصلی">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? "bg-blue-600 text-white"
                  : "text-(--muted) hover:text-(--foreground) hover:bg-(--surface-muted)"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <Separator />

      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Avatar size="sm" className="shrink-0">
            <Avatar.Fallback className="bg-blue-600/15 text-blue-600 dark:text-blue-400 font-mono text-xs font-semibold">
              {userInitial}
            </Avatar.Fallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p
              dir="ltr"
              className="text-xs font-mono tabular-nums font-semibold truncate text-right"
            >
              {formatMobileReadable(user.mobile)}
            </p>
            <p className="text-[11px] text-(--muted) truncate">
              {user.role === "admin" ? "مدیر سیستم" : "حساب کاربری"}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          fullWidth
          isPending={loggingOut}
          isDisabled={loggingOut}
          onPress={handleLogout}
          className="whitespace-nowrap"
        >
          <LogOutIcon className="w-4 h-4" />
          <span>خروج از حساب</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-(--canvas)">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-l border-(--border-hairline) bg-(--surface) sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-(--surface) border-l border-(--border-hairline) shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-14 sticky top-0 z-30 border-b border-(--border-hairline) bg-(--surface)/95 backdrop-blur-sm">
          <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                aria-label="باز کردن منو"
                onPress={() => setMobileMenuOpen(true)}
                className="lg:hidden shrink-0"
              >
                <MenuIcon className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-(--muted) hidden sm:inline whitespace-nowrap">
                  پنل مدیریت
                </span>
                <span
                  aria-hidden="true"
                  className="text-(--muted) hidden sm:inline"
                >
                  /
                </span>
                <span className="font-semibold truncate">
                  {currentNav.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                isIconOnly
                aria-label={theme === "dark" ? "حالت روشن" : "حالت تاریک"}
                onPress={onToggleTheme}
              >
                {theme === "dark" ? (
                  <SunIcon className="w-4 h-4" />
                ) : (
                  <MoonIcon className="w-4 h-4" />
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                isPending={loggingOut}
                onPress={handleLogout}
                className="hidden sm:inline-flex whitespace-nowrap shrink-0"
              >
                <LogOutIcon className="w-4 h-4" />
                <span>خروج</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {currentNav.label}
            </h1>
            <p className="text-xs sm:text-sm text-(--muted)">
              {currentNav.subtitle}
            </p>
          </div>

          {section === "overview" && (
            <OverviewSection
              user={user}
              sessions={sessions}
              devices={devices}
              loading={dataLoading}
              onNavigate={handleNavigate}
            />
          )}

          {section === "devices" && (
            <DevicesSection
              devices={devices}
              loading={dataLoading}
              onRefresh={loadWorkspaceData}
            />
          )}

          {section === "sessions" && (
            <SessionsSection
              sessions={sessions}
              loading={dataLoading}
              onRefresh={loadWorkspaceData}
              onLoggedOutAll={onLoggedOut}
            />
          )}

          {section === "security" && (
            <SecuritySection
              user={user}
              onUserUpdated={async () => {
                await onRefreshUser();
                await loadWorkspaceData();
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
