"use client";

import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/account/dialogs";
import { DeviceFormDialog } from "@/components/devices/device-form-dialog";
import { UploadsDialog } from "@/components/devices/uploads-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { authedRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { errorMessage } from "@/lib/errors";
import { formatRelative } from "@/lib/format";
import type { Device, Paginated } from "@/lib/types";

const PAGE_SIZE = 10;

interface FormState {
  device: Device | null;
}

export default function DevicesPage() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "operator";

  const [data, setData] = useState<Paginated<Device> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  const [form, setForm] = useState<FormState | null>(null);
  const [uploadsFor, setUploadsFor] = useState<Device | null>(null);
  const [toDelete, setToDelete] = useState<Device | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (search) query.set("search", search);

    authedRequest<Paginated<Device>>(`/devices?${query.toString()}`)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setLoadError(null);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [canManage, page, search, attempt]);

  const reload = () => setAttempt((n) => n + 1);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await authedRequest(`/devices/${toDelete.uid}`, { method: "DELETE" });
      toast.add({ type: "success", title: "دستگاه حذف شد" });
      const lastOnPage = data?.items.length === 1;
      setToDelete(null);
      if (lastOnPage && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      setDeleteError(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  if (!canManage) {
    return (
      <Alert variant="destructive" className="rounded-xl">
        <AlertTitle className="font-bold">دسترسی ندارید</AlertTitle>
        <AlertDescription className="mt-1">
          مدیریت دستگاه‌ها فقط برای مدیر و اپراتور در دسترس است.
        </AlertDescription>
      </Alert>
    );
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div dir="rtl" className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            مدیریت دستگاه‌ها
          </h1>
          <p className="text-sm text-muted-foreground">
            سنسورهای ثبت‌شده را اضافه، ویرایش یا حذف کنید و فایل‌های ارسالی آن‌ها
            را ببینید.
          </p>
        </div>
        <Button
          className="h-10 gap-2 rounded-xl px-4 font-bold"
          onClick={() => setForm({ device: null })}
        >
          <Plus className="size-4" />
          افزودن دستگاه
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute inset-s-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجوی نام یا کد دستگاه"
          aria-label="جستجوی دستگاه"
          className="h-11 rounded-xl bg-card ps-10 pe-3.5 text-sm"
        />
      </div>

      {loadError ? (
        <Alert variant="destructive" className="rounded-xl">
          <AlertTitle className="font-bold">
            فهرست دستگاه‌ها بارگذاری نشد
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
      ) : data === null ? (
        <ul className="flex flex-col gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <Skeleton className="h-20 w-full rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-border bg-muted/50 text-muted-foreground">
            <Cpu className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            {search
              ? "دستگاهی با این مشخصات پیدا نشد."
              : "هنوز دستگاهی ثبت نشده است."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((device) => (
            <li
              key={device.uid}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-xl border ${
                    device.isActive
                      ? "border-primary/25 bg-primary/10 text-primary"
                      : "border-border/80 bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <Cpu className="size-5" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-bold text-foreground">
                      {device.name}
                    </span>
                    <Badge
                      variant={device.isActive ? "default" : "secondary"}
                      className="rounded-lg px-2 py-0.5 text-xs font-semibold"
                    >
                      {device.isActive ? "فعال" : "غیرفعال"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    <span
                      dir="ltr"
                      className="inline-block font-mono text-xs text-foreground/80"
                    >
                      {device.code}
                    </span>
                    <span className="mx-1.5">•</span>
                    {device.lastSeenAt
                      ? `آخرین داده ${formatRelative(device.lastSeenAt)}`
                      : "هنوز داده‌ای ارسال نکرده"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 gap-1.5 rounded-xl px-3 font-semibold"
                  onClick={() => setUploadsFor(device)}
                >
                  <FileText className="size-3.5" />
                  دریافتی‌ها
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 gap-1.5 rounded-xl px-3 font-semibold"
                  onClick={() => setForm({ device })}
                >
                  <Pencil className="size-3.5" />
                  ویرایش
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-9 gap-1.5 rounded-xl px-3 font-semibold"
                  onClick={() => {
                    setDeleteError(null);
                    setToDelete(device);
                  }}
                >
                  <Trash2 className="size-3.5" />
                  حذف
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.total > data.limit ? (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            className="h-9 gap-1.5 rounded-xl px-3.5"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronRight className="size-4" />
            قبلی
          </Button>
          <span className="text-sm text-muted-foreground">
            صفحه {page.toLocaleString("fa-IR")} از{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            variant="outline"
            className="h-9 gap-1.5 rounded-xl px-3.5"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}

      {form ? (
        <DeviceFormDialog
          key={form.device?.uid ?? "new"}
          device={form.device}
          open
          onOpenChange={(open) => {
            if (!open) setForm(null);
          }}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      ) : null}

      <UploadsDialog
        device={uploadsFor}
        onOpenChange={(open) => {
          if (!open) setUploadsFor(null);
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
        title="این دستگاه حذف شود؟"
        body={
          toDelete
            ? `«${toDelete.name}» حذف می‌شود و دیگر داده‌ای از آن پذیرفته نخواهد شد.`
            : ""
        }
        confirmLabel="حذف دستگاه"
        busy={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
