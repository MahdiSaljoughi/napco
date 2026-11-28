import type { Metadata } from "next";
import { LoginFlow } from "@/components/auth/login-flow";

export const metadata: Metadata = { title: "ورود" };

export default function LoginPage() {
  return <LoginFlow />;
}
