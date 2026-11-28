"use client";

import { useState } from "react";
import { FormDialog } from "@/components/account/dialogs";
import { Field } from "@/components/auth/fields";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { authedRequest } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { toEnglishDigits } from "@/lib/mobile";
import type { Device } from "@/lib/types";

const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;

interface FormErrors {
  name?: string;
  code?: string;
}

function validate(name: string, code: string): FormErrors {
  const errors: FormErrors = {};
  if (name.length < 2) errors.name = "نام دستگاه حداقل ۲ کاراکتر باشد";
  else if (name.length > 120) errors.name = "نام دستگاه حداکثر ۱۲۰ کاراکتر باشد";
  if (!CODE_PATTERN.test(code)) {
    errors.code =
      "کد ۲ تا ۶۴ کاراکتر و فقط شامل حروف انگلیسی، عدد، خط تیره و زیرخط باشد";
  }
  return errors;
}

export function DeviceFormDialog({
  device,
  open,
  onOpenChange,
  onSaved,
}: {
  device: Device | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (device: Device) => void;
}) {
  const [name, setName] = useState(device?.name ?? "");
  const [code, setCode] = useState(device?.code ?? "");
  const [isActive, setIsActive] = useState(device?.isActive ?? true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const payload = { name: name.trim(), code: code.trim(), isActive };
    const found = validate(payload.name, payload.code);
    setErrors(found);
    if (found.name || found.code) return;

    setBusy(true);
    setError(null);
    try {
      const saved = device
        ? await authedRequest<Device>(`/devices/${device.uid}`, {
            method: "PATCH",
            body: payload,
          })
        : await authedRequest<Device>("/devices", {
            method: "POST",
            body: payload,
          });
      toast.add({
        type: "success",
        title: device ? "دستگاه ویرایش شد" : "دستگاه اضافه شد",
      });
      onSaved(saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={device ? "ویرایش دستگاه" : "افزودن دستگاه"}
      description={
        device
          ? "اگر کد دستگاه را عوض کنید، دستگاه باید از این به بعد با کد جدید داده ارسال کند."
          : "کد دستگاه را خودتان تعیین می‌کنید و دستگاه برای ارسال داده از همین کد استفاده می‌کند."
      }
      submitLabel={device ? "ذخیره تغییرات" : "افزودن"}
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
    >
      <Field label="نام دستگاه" error={errors.name}>
        {(a11y) => (
          <Input
            {...a11y}
            name="name"
            autoFocus
            autoComplete="off"
            placeholder="مثلاً ترددشمار اتوبان همت"
            disabled={busy}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-xl bg-background/80 px-3.5 transition-colors focus-visible:border-primary"
          />
        )}
      </Field>

      <Field label="کد دستگاه" error={errors.code}>
        {(a11y) => (
          <Input
            {...a11y}
            dir="ltr"
            name="code"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="NAP-04"
            disabled={busy}
            value={code}
            onChange={(e) => setCode(toEnglishDigits(e.target.value))}
            className="h-11 rounded-xl bg-background/80 px-3.5 text-left font-mono tracking-wide transition-colors focus-visible:border-primary"
          />
        )}
      </Field>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-border/80 bg-muted/35 p-3.5">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">دریافت داده</span>
          <span className="text-xs text-muted-foreground">
            با غیرفعال شدن، داده‌ی ارسالی این دستگاه پذیرفته نمی‌شود.
          </span>
        </div>
        <Switch
          checked={isActive}
          onCheckedChange={setIsActive}
          disabled={busy}
          aria-label="فعال بودن دستگاه"
        />
      </div>
    </FormDialog>
  );
}
