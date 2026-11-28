export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** پیام فارسی قابل‌نمایش برای هر خطایی که از fetch/API می‌آید. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) {
    return "اتصال به سرور برقرار نشد. اینترنت خود را بررسی کنید.";
  }
  return "مشکلی پیش آمد. دوباره تلاش کنید.";
}

/** Nest خطای ValidationPipe را به‌صورت آرایه‌ی message برمی‌گرداند. */
export function parseNestMessage(body: unknown, status: number): string {
  const fallback =
    status >= 500
      ? "سرور در دسترس نیست. کمی بعد دوباره تلاش کنید."
      : "درخواست ناموفق بود.";
  if (!body || typeof body !== "object") return fallback;
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) {
    const first = message.find((m) => typeof m === "string");
    return typeof first === "string" ? first : fallback;
  }
  return typeof message === "string" && message ? message : fallback;
}
