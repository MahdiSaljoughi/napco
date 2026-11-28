"use client";

import { Toaster } from "@/components/ui/toast";
import { ThemeProvider } from "./theme.provider";
import { AuthProvider } from "@/lib/auth-context";
import type { ReactNode } from "react";
// import { QueryProvider } from "./query.provider";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      {/* <QueryProvider> */}
      <AuthProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </AuthProvider>
      {/* </QueryProvider> */}
    </>
  );
}
