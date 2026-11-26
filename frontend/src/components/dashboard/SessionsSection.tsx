"use client";

import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Modal,
  Skeleton,
  Spinner,
  toast,
} from "@heroui/react";
import { api, ApiClientError } from "@/lib/api-client";
import { formatPersianDate } from "@/lib/mobile";
import type { SessionInfo } from "@/lib/types";
import { LaptopIcon, LogOutIcon, RefreshIcon, TrashIcon } from "../icons";

interface SessionsSectionProps {
  sessions: SessionInfo[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onLoggedOutAll: () => void;
}

export function SessionsSection({
  sessions,
  loading,
  onRefresh,
  onLoggedOutAll,
}: SessionsSectionProps) {
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const otherSessionsCount = sessions.filter((s) => !s.current).length;

  const handleRevokeSession = async (session: SessionInfo) => {
    setBusySessionId(session.id);
    try {
      await api.revokeSession(session.id);
      toast.success("نشست با موفقیت لغو شد");
      await onRefresh();
    } catch (err) {
      toast.danger(
        err instanceof ApiClientError ? err.message : "خطا در لغو نشست",
      );
    } finally {
      setBusySessionId(null);
    }
  };

  const handleRevokeOthers = async () => {
    setRevokingOthers(true);
    try {
      await api.revokeOtherSessions();
      toast.success("تمام نشست‌های دیگر با موفقیت لغو شدند");
      await onRefresh();
    } catch (err) {
      toast.danger(
        err instanceof ApiClientError ? err.message : "خطا در لغو نشست‌ها",
      );
    } finally {
      setRevokingOthers(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await api.logoutAll();
      toast.success("خروج از تمام دستگاه‌ها انجام شد");
      setLogoutAllOpen(false);
      onLoggedOutAll();
    } catch (err) {
      toast.danger(
        err instanceof ApiClientError ? err.message : "خطا در خروج همگانی",
      );
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <Alert status="accent">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title className="text-sm font-semibold">
            پایش و کنترل نشست‌های فعال
          </Alert.Title>
          <Alert.Description className="text-xs">
            هر ورود یک خانواده توکن مستقل با چرخش امن Refresh Token ایجاد می‌کند. در صورت مشاهده دستگاه ناشناس می‌توانید دسترسی آن را فوراً قطع کنید.
          </Alert.Description>
        </Alert.Content>
      </Alert>

      <Card className="border border-(--border-hairline) bg-(--surface)">
        <Card.Header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Card.Title className="text-base font-semibold">
              نشست‌های متصل ({sessions.length.toLocaleString("fa-IR")})
            </Card.Title>
            <Card.Description className="text-xs text-(--muted)">
              فهرست مرورگرها و دستگاه‌های دارای توکن معتبر
            </Card.Description>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onPress={() => onRefresh()}
              isDisabled={loading}
              className="whitespace-nowrap shrink-0"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>بروزرسانی</span>
            </Button>

            <Button
              size="sm"
              variant="secondary"
              onPress={handleRevokeOthers}
              isPending={revokingOthers}
              isDisabled={revokingOthers || otherSessionsCount === 0}
              className="whitespace-nowrap shrink-0"
            >
              {revokingOthers ? <Spinner size="sm" /> : null}
              <span>خاتمه سایر نشست‌ها</span>
            </Button>

            <Button
              size="sm"
              variant="danger-soft"
              onPress={() => setLogoutAllOpen(true)}
              className="whitespace-nowrap shrink-0"
            >
              <LogOutIcon className="w-4 h-4" />
              <span>خروج از همه</span>
            </Button>
          </div>
        </Card.Header>

        <Card.Content className="p-0">
          {loading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-(--muted)">
              هیچ نشست فعالی یافت نشد.
            </div>
          ) : (
            <div className="divide-y divide-(--border-hairline)">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-(--surface-muted)/40 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="p-2.5 rounded-xl bg-(--surface-muted) text-(--foreground) shrink-0 mt-0.5">
                      <LaptopIcon className="w-4 h-4" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold truncate">
                          {session.deviceName}
                        </span>
                        {session.current && (
                          <>
                            <span aria-hidden="true" className="text-(--muted)">
                              ·
                            </span>
                            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                              این دستگاه (نشست فعلی)
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted)">
                        <span dir="ltr" className="font-mono tabular-nums">
                          {session.ip}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          شروع: {formatPersianDate(session.createdAt)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          آخرین فعالیت: {formatPersianDate(session.lastUsedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end shrink-0">
                    {session.current ? (
                      <span className="text-xs text-(--muted) px-2">
                        فعال
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger-soft"
                        isPending={busySessionId === session.id}
                        isDisabled={busySessionId === session.id}
                        onPress={() => handleRevokeSession(session)}
                        className="whitespace-nowrap shrink-0"
                      >
                        {busySessionId === session.id ? (
                          <Spinner size="sm" />
                        ) : (
                          <TrashIcon className="w-3.5 h-3.5" />
                        )}
                        <span>خاتمه نشست</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card.Content>
      </Card>

      <Modal isOpen={logoutAllOpen} onOpenChange={setLogoutAllOpen}>
        <Modal.Backdrop>
          <Modal.Container size="sm" placement="center">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>خروج از تمام دستگاه‌ها</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body className="text-sm text-(--muted)">
                با تأیید این گزینه، تمام نشست‌های فعال از جمله نشست فعلی شما لغو می‌شوند و برای استفاده مجدد باید دوباره وارد شوید.
              </Modal.Body>
              <Modal.Footer className="flex items-center justify-end gap-2 pt-3">
                <Button
                  variant="outline"
                  onPress={() => setLogoutAllOpen(false)}
                >
                  انصراف
                </Button>
                <Button
                  variant="danger"
                  isPending={loggingOutAll}
                  isDisabled={loggingOutAll}
                  onPress={handleLogoutAll}
                >
                  {loggingOutAll ? <Spinner size="sm" /> : null}
                  <span>خروج از همه نشست‌ها</span>
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
