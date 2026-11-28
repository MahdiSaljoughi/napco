"use client";

import type { ReactNode, SyntheticEvent } from "react";
import { AlertTriangle } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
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

export function FormDialog({
                             open,
                             onOpenChange,
                             title,
                             description,
                             submitLabel,
                             busy,
                             error,
                             onSubmit,
                             children,
                           }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!busy) onSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (busy && !o ? undefined : onOpenChange(o))}>
      <DialogContent className="rounded-2xl border-border bg-card text-card-foreground shadow-xl sm:max-w-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <DialogHeader className="gap-1.5 text-right">
            <DialogTitle className="text-lg font-extrabold text-foreground">
              {title}
            </DialogTitle>
            {description ? (
              <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
                {description}
              </DialogDescription>
            ) : null}
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {children}
            <FormAlert message={error} />
          </div>
          <DialogFooter className="gap-2 pt-1 sm:justify-end">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="rounded-xl px-4"
                />
              }
            >
              انصراف
            </DialogClose>
            <Button type="submit" loading={busy} className="rounded-xl px-5 font-bold">
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
                                open,
                                onOpenChange,
                                title,
                                body,
                                confirmLabel,
                                busy,
                                error,
                                onConfirm,
                              }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  error?: string | null;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => (busy && !o ? undefined : onOpenChange(o))}>
      <DialogContent
        showCloseButton={false}
        className="rounded-2xl border-border bg-card text-card-foreground shadow-xl sm:max-w-md"
      >
        <DialogHeader className="gap-2.5 text-right">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-destructive/25 bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <DialogTitle className="text-lg font-extrabold text-foreground">
              {title}
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {body}
          </DialogDescription>
        </DialogHeader>
        <FormAlert message={error ?? null} />
        <DialogFooter className="gap-2 pt-1 sm:justify-end">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                className="rounded-xl px-4"
              />
            }
          >
            انصراف
          </DialogClose>
          <Button
            variant="destructive"
            loading={busy}
            onClick={onConfirm}
            className="rounded-xl px-5 font-bold"
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}