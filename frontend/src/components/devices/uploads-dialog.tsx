"use client";

import { ArrowRight, FileText, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { authedRequest } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatBytes, formatDateTime, formatRelative } from "@/lib/format";
import type {
  Device,
  DeviceUpload,
  DeviceUploadDetail,
  Paginated,
} from "@/lib/types";

const PAGE_SIZE = 10;

function IngestHint({ code }: { code: string }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/api/v1/ingest/${code}`;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-muted/35 p-3.5">
      <span className="text-xs font-semibold text-muted-foreground">
        آدرس ارسال داده (متد POST، بدنه‌ی درخواست همان فایل متنی)
      </span>
      <pre
        dir="ltr"
        className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-background/80 p-2.5 text-left font-mono text-xs text-foreground"
      >
        {`curl -X POST --data-binary @data.txt \\\n  -H "Content-Type: text/plain" \\\n  ${url}`}
      </pre>
    </div>
  );
}

function UploadDetailView({
  deviceUid,
  uploadUid,
  onBack,
}: {
  deviceUid: string;
  uploadUid: string;
  onBack: () => void;
}) {
  const [detail, setDetail] = useState<DeviceUploadDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authedRequest<DeviceUploadDetail>(
      `/devices/${deviceUid}/uploads/${uploadUid}`,
    )
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [deviceUid, uploadUid]);

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit gap-1.5 rounded-xl px-2.5"
        onClick={onBack}
      >
        <ArrowRight className="size-3.5" />
        بازگشت به فهرست
      </Button>

      {loadError ? (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      ) : detail === null ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(detail.createdAt)}
            <span className="mx-1.5">•</span>
            {formatBytes(detail.sizeBytes)}
            {detail.truncated ? (
              <>
                <span className="mx-1.5">•</span>
                فقط ابتدای فایل نمایش داده می‌شود
              </>
            ) : null}
          </p>
          <pre
            dir="ltr"
            className="max-h-[50dvh] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-border/80 bg-muted/35 p-3 text-left font-mono text-xs leading-relaxed text-foreground"
          >
            {detail.preview}
          </pre>
        </>
      )}
    </div>
  );
}

export function UploadsDialog({
  device,
  onOpenChange,
}: {
  device: Device | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={device !== null} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border-border bg-card text-card-foreground shadow-xl sm:max-w-2xl">
        {device ? (
          <UploadsBody key={device.uid} device={device} />
        ) : null}
        <DialogFooter className="sm:justify-end">
          <DialogClose
            render={<Button type="button" variant="outline" className="rounded-xl px-4" />}
          >
            بستن
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UploadsBody({ device }: { device: Device }) {
  const [items, setItems] = useState<DeviceUpload[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authedRequest<Paginated<DeviceUpload>>(
      `/devices/${device.uid}/uploads?page=${page}&limit=${PAGE_SIZE}`,
    )
      .then((r) => {
        if (cancelled) return;
        setItems((prev) => (page === 1 ? r.items : [...(prev ?? []), ...r.items]));
        setTotal(r.total);
        setLoadError(null);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [device.uid, page, attempt]);

  const reload = () => {
    setItems(null);
    setLoadError(null);
    if (page === 1) setAttempt((n) => n + 1);
    else setPage(1);
  };

  const canLoadMore = items !== null && items.length < total;

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader className="gap-1.5 text-right">
        <DialogTitle className="text-lg font-extrabold text-foreground">
          فایل‌های دریافتی {device.name}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
          کد دستگاه:{" "}
          <span dir="ltr" className="inline-block font-mono text-foreground/80">
            {device.code}
          </span>
        </DialogDescription>
      </DialogHeader>

      {selected ? (
        <UploadDetailView
          deviceUid={device.uid}
          uploadUid={selected}
          onBack={() => setSelected(null)}
        />
      ) : (
        <>
          <IngestHint code={device.code} />

          {loadError ? (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{loadError}</AlertDescription>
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
          ) : items === null ? (
            <ul className="flex flex-col gap-2" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <li key={i}>
                  <Skeleton className="h-14 w-full rounded-xl" />
                </li>
              ))}
            </ul>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center text-sm text-muted-foreground">
              هنوز فایلی از این دستگاه دریافت نشده است.
            </div>
          ) : (
            <ul className="flex max-h-[40dvh] flex-col gap-2 overflow-y-auto">
              {items.map((u) => (
                <li key={u.uid}>
                  <button
                    type="button"
                    onClick={() => setSelected(u.uid)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border/80 bg-muted/35 p-3 text-start transition-colors hover:border-primary/40 hover:bg-accent/50"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary">
                      <FileText className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-bold text-foreground">
                        {formatRelative(u.createdAt)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {formatDateTime(u.createdAt)}
                        <span className="mx-1.5">•</span>
                        {formatBytes(u.sizeBytes)}
                        {u.sourceIp ? (
                          <>
                            <span className="mx-1.5">•</span>
                            <span dir="ltr" className="inline-block font-mono">
                              {u.sourceIp}
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {canLoadMore ? (
            <Button
              type="button"
              variant="outline"
              className="w-fit self-center rounded-xl px-4"
              onClick={() => setPage((p) => p + 1)}
            >
              بارگذاری بیشتر
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
