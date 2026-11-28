import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotFlow } from "@/components/auth/forgot-flow";

export const metadata: Metadata = { title: "بازیابی رمز عبور" };

export default function ForgotPasswordPage() {
  // useSearchParams داخل ForgotFlow به Suspense نیاز دارد
  return (
    <Suspense>
      <ForgotFlow />
    </Suspense>
  );
}
