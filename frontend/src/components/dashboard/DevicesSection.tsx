"use client";

import React, { useMemo, useState } from "react";
import {
  Button,
  Card,
  Input,
  InputGroup,
  Label,
  Modal,
  Skeleton,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { api, ApiClientError } from "@/lib/api-client";
import { formatPersianDate } from "@/lib/mobile";
import type {
  CreateDevicePayload,
  DeviceItem,
  DeviceStatus,
  DeviceType,
} from "@/lib/types";
import {
  CpuIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from "../icons";

interface DevicesSectionProps {
  devices: DeviceItem[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<DeviceStatus, string> = {
  online: "آنلاین",
  offline: "آفلاین",
  maintenance: "در حال نگهداری",
};

const STATUS_CLASSES: Record<DeviceStatus, string> = {
  online: "text-emerald-600 dark:text-emerald-400",
  offline: "text-red-600 dark:text-red-400",
  maintenance: "text-amber-600 dark:text-amber-400",
};

const TYPE_LABELS: Record<DeviceType, string> = {
  controller: "کنترلر مرکزی",
  gateway: "درگاه شبکه",
  sensor: "سنسور محیطی",
  panel: "پنل کاربری",
};

const EMPTY_FORM: CreateDevicePayload = {
  name: "",
  serialNumber: "",
  type: "controller",
  status: "online",
  location: "",
  firmwareVersion: "v1.0.0",
};

export function DevicesSection({
  devices,
  loading,
  onRefresh,
}: DevicesSectionProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DeviceStatus>("all");

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<DeviceItem | null>(null);
  const [form, setForm] = useState<CreateDevicePayload>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete modal state
  const [deletingDevice, setDeletingDevice] = useState<DeviceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((device) => {
      if (statusFilter !== "all" && device.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        device.name.toLowerCase().includes(q) ||
        device.serialNumber.toLowerCase().includes(q) ||
        device.location.toLowerCase().includes(q)
      );
    });
  }, [devices, search, statusFilter]);

  const openCreateModal = () => {
    setEditingDevice(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (device: DeviceItem) => {
    setEditingDevice(device);
    setForm({
      name: device.name,
      serialNumber: device.serialNumber,
      type: device.type,
      status: device.status,
      location: device.location,
      firmwareVersion: device.firmwareVersion,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim()) {
      setFormError("نام دستگاه الزامی است");
      return;
    }
    if (!form.serialNumber.trim()) {
      setFormError("شماره سریال الزامی است");
      return;
    }

    setSubmitting(true);
    try {
      if (editingDevice) {
        await api.updateDevice(editingDevice.id, form);
        toast.success("اطلاعات دستگاه به‌روزرسانی شد");
      } else {
        await api.createDevice(form);
        toast.success("دستگاه جدید ثبت شد");
      }
      setIsFormOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : "خطا در ذخیره دستگاه",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDevice) return;
    setDeleting(true);
    try {
      await api.deleteDevice(deletingDevice.id);
      toast.success("دستگاه حذف شد");
      setDeletingDevice(null);
      await onRefresh();
    } catch (err) {
      toast.danger(
        err instanceof ApiClientError ? err.message : "خطا در حذف دستگاه",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="border border-(--border-hairline) bg-(--surface)">
        <Card.Content className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="w-full sm:max-w-xs">
              <InputGroup>
                <InputGroup.Prefix className="text-(--muted)">
                  <SearchIcon className="w-4 h-4" />
                </InputGroup.Prefix>
                <InputGroup.Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجو بر اساس نام، سریال یا محل..."
                  aria-label="جستجوی دستگاه"
                />
              </InputGroup>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-(--surface-muted) overflow-x-auto">
              {(["all", "online", "offline", "maintenance"] as const).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === key
                        ? "bg-(--surface) text-(--foreground) shadow-xs"
                        : "text-(--muted) hover:text-(--foreground)"
                    }`}
                  >
                    {key === "all" ? "همه" : STATUS_LABELS[key]}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onPress={() => onRefresh()}
              isDisabled={loading}
              className="whitespace-nowrap shrink-0"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>بروزرسانی</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onPress={openCreateModal}
              className="whitespace-nowrap shrink-0"
            >
              <PlusIcon className="w-4 h-4" />
              <span>افزودن دستگاه</span>
            </Button>
          </div>
        </Card.Content>
      </Card>

      {/* Devices List / Table */}
      <Card className="border border-(--border-hairline) bg-(--surface)">
        <Card.Content className="p-0">
          {loading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-xl bg-(--surface-muted) flex items-center justify-center text-(--muted)">
                <CpuIcon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold">
                  {devices.length === 0
                    ? "هنوز دستگاهی ثبت نشده است"
                    : "دستگاهی با این فیلتر پیدا نشد"}
                </h3>
                <p className="text-xs text-(--muted) max-w-md mx-auto">
                  {devices.length === 0
                    ? "برای شروع مدیریت سخت‌افزارها، اولین دستگاه خود را اضافه کنید."
                    : "عبارت جستجو یا فیلتر وضعیت را تغییر دهید."}
                </p>
              </div>
              {devices.length === 0 && (
                <div className="pt-1">
                  <Button variant="primary" size="sm" onPress={openCreateModal}>
                    <PlusIcon className="w-4 h-4" />
                    <span>افزودن اولین دستگاه</span>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="border-b border-(--border-hairline) text-xs text-(--muted)">
                    <tr>
                      <th className="py-3.5 px-5 font-medium">نام دستگاه</th>
                      <th className="py-3.5 px-4 font-medium">شماره سریال</th>
                      <th className="py-3.5 px-4 font-medium">نوع</th>
                      <th className="py-3.5 px-4 font-medium">وضعیت</th>
                      <th className="py-3.5 px-4 font-medium">محل نصب</th>
                      <th className="py-3.5 px-4 font-medium">نسخه فریم‌ور</th>
                      <th className="py-3.5 px-4 font-medium">آخرین اتصال</th>
                      <th className="py-3.5 px-5 font-medium text-left">
                        عملیات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-(--border-hairline)">
                    {filteredDevices.map((device) => (
                      <tr
                        key={device.id}
                        className="hover:bg-(--surface-muted)/50 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium">
                          {device.name}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3.5 px-4 font-mono text-xs tabular-nums text-right"
                        >
                          {device.serialNumber}
                        </td>
                        <td className="py-3.5 px-4 text-(--muted)">
                          {TYPE_LABELS[device.type] ?? device.type}
                        </td>
                        <td
                          className={`py-3.5 px-4 font-medium whitespace-nowrap ${
                            STATUS_CLASSES[device.status]
                          }`}
                        >
                          {STATUS_LABELS[device.status]}
                        </td>
                        <td className="py-3.5 px-4 text-(--muted)">
                          {device.location}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3.5 px-4 font-mono text-xs tabular-nums text-right"
                        >
                          {device.firmwareVersion}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-(--muted) tabular-nums whitespace-nowrap">
                          {formatPersianDate(device.lastSeenAt)}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              aria-label={`ویرایش ${device.name}`}
                              onPress={() => openEditModal(device)}
                            >
                              <EditIcon className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              aria-label={`حذف ${device.name}`}
                              onPress={() => setDeletingDevice(device)}
                              className="text-red-600 dark:text-red-400"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-(--border-hairline)">
                {filteredDevices.map((device) => (
                  <div key={device.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-sm font-semibold truncate">
                          {device.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted)">
                          <span dir="ltr" className="font-mono tabular-nums">
                            {device.serialNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{TYPE_LABELS[device.type] ?? device.type}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium ${STATUS_CLASSES[device.status]}`}
                          >
                            {STATUS_LABELS[device.status]}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          isIconOnly
                          aria-label={`ویرایش ${device.name}`}
                          onPress={() => openEditModal(device)}
                        >
                          <EditIcon className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          isIconOnly
                          aria-label={`حذف ${device.name}`}
                          onPress={() => setDeletingDevice(device)}
                          className="text-red-600 dark:text-red-400"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-(--muted)">
                      <span>محل: {device.location}</span>
                      <span dir="ltr" className="font-mono tabular-nums">
                        {device.firmwareVersion}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card.Content>
      </Card>

      {/* Create / Edit Modal */}
      <Modal isOpen={isFormOpen} onOpenChange={setIsFormOpen}>
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>
                  {editingDevice ? "ویرایش مشخصات دستگاه" : "ثبت دستگاه جدید"}
                </Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>

              <form onSubmit={handleSave}>
                <Modal.Body className="space-y-4 py-2">
                  {formError && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {formError}
                    </p>
                  )}

                  <TextField
                    fullWidth
                    value={form.name}
                    onChange={(v) => setForm((f) => ({ ...f, name: v }))}
                  >
                    <Label className="text-sm font-medium">نام دستگاه</Label>
                    <Input placeholder="مثلاً: کنترلر مرکزی طبقه دوم" />
                  </TextField>

                  <TextField
                    fullWidth
                    value={form.serialNumber}
                    onChange={(v) =>
                      setForm((f) => ({ ...f, serialNumber: v }))
                    }
                  >
                    <Label className="text-sm font-medium">شماره سریال</Label>
                    <Input
                      dir="ltr"
                      placeholder="NPC-CTRL-0001"
                      className="text-left font-mono"
                    />
                  </TextField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="device-type"
                        className="text-sm font-medium block"
                      >
                        نوع دستگاه
                      </label>
                      <select
                        id="device-type"
                        value={form.type}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            type: e.target.value as DeviceType,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-(--border-hairline) bg-(--surface) text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="controller">کنترلر مرکزی</option>
                        <option value="gateway">درگاه شبکه</option>
                        <option value="sensor">سنسور محیطی</option>
                        <option value="panel">پنل کاربری</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="device-status"
                        className="text-sm font-medium block"
                      >
                        وضعیت
                      </label>
                      <select
                        id="device-status"
                        value={form.status}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            status: e.target.value as DeviceStatus,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-(--border-hairline) bg-(--surface) text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="online">آنلاین</option>
                        <option value="offline">آفلاین</option>
                        <option value="maintenance">در حال نگهداری</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextField
                      fullWidth
                      value={form.location}
                      onChange={(v) => setForm((f) => ({ ...f, location: v }))}
                    >
                      <Label className="text-sm font-medium">محل نصب</Label>
                      <Input placeholder="تهران - ساختمان مرکزی" />
                    </TextField>

                    <TextField
                      fullWidth
                      value={form.firmwareVersion}
                      onChange={(v) =>
                        setForm((f) => ({ ...f, firmwareVersion: v }))
                      }
                    >
                      <Label className="text-sm font-medium">نسخه فریم‌ور</Label>
                      <Input
                        dir="ltr"
                        placeholder="v1.0.0"
                        className="text-left font-mono"
                      />
                    </TextField>
                  </div>
                </Modal.Body>

                <Modal.Footer className="flex items-center justify-end gap-2 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => setIsFormOpen(false)}
                  >
                    انصراف
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isPending={submitting}
                    isDisabled={submitting}
                  >
                    {submitting ? <Spinner size="sm" /> : null}
                    <span>{editingDevice ? "ذخیره تغییرات" : "ثبت دستگاه"}</span>
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingDevice)}
        onOpenChange={(open) => {
          if (!open) setDeletingDevice(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="sm" placement="center">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>حذف دستگاه</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body className="text-sm text-(--muted)">
                آیا از حذف دستگاه{" "}
                <strong className="text-(--foreground)">
                  {deletingDevice?.name}
                </strong>{" "}
                مطمئن هستید؟ این عملیات قابل بازگشت نیست.
              </Modal.Body>
              <Modal.Footer className="flex items-center justify-end gap-2 pt-3">
                <Button
                  variant="outline"
                  onPress={() => setDeletingDevice(null)}
                >
                  انصراف
                </Button>
                <Button
                  variant="danger"
                  isPending={deleting}
                  isDisabled={deleting}
                  onPress={handleConfirmDelete}
                >
                  {deleting ? <Spinner size="sm" /> : null}
                  <span>حذف دستگاه</span>
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
