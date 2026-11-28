"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Menu, X } from "lucide-react";
import { Brand } from "../brand";
import { ThemeToggle } from "../theme-toggle";
import { Button } from "../ui/button";
import { useAuth } from "@/lib/auth-context";
import { formatMobile } from "@/lib/mobile";

const NAV_ITEMS = [
  { label: "خانه", href: "/" },
  { label: "قابلیت‌ها", href: "/#features" },
  { label: "معماری", href: "/#architecture" },
];

const DEVICES_ITEM = { label: "دستگاه‌ها", href: "/devices" };

export const MainHeader = () => {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const canManageDevices = user?.role === "admin" || user?.role === "operator";
  const navItems = canManageDevices ? [...NAV_ITEMS, DEVICES_ITEM] : NAV_ITEMS;

  return (
    <header
      dir="rtl"
      className="sticky top-0 z-40 border-b border-border/80 bg-card/85 backdrop-blur-md supports-[backdrop-filter]:bg-card/75"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 lg:px-10 h-16">
        <div className="flex items-center gap-6 lg:gap-10">
          <Link href="/" className="shrink-0 transition-opacity hover:opacity-90">
            <Brand />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "text-primary bg-primary/10 font-bold"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {user ? (
            <>
              <span
                dir="ltr"
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-muted/70 border border-border/70 text-xs font-medium text-muted-foreground"
              >
                {formatMobile(user.mobile)}
              </span>

              <Button
                className="rounded-xl px-4 h-10 gap-2"
                variant="destructive"
                size="sm"
                onClick={() => {
                  void signOut();
                }}
              >
                <LogOut className="w-4 h-4 rtl:-scale-x-100" />
                <span className="hidden sm:inline">خروج</span>
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button className="rounded-xl px-4 h-10 gap-2 font-semibold" size="sm">
                <LogIn className="w-4 h-4" />
                <span>ورود</span>
              </Button>
            </Link>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden rounded-xl h-10 w-10"
            aria-label="باز کردن منو"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};