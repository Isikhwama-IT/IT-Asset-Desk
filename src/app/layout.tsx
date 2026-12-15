import type { Metadata } from "next";
import "@fontsource-variable/dm-sans/standard.css";
import "@fontsource-variable/dm-sans/standard-italic.css";
import "@fontsource/dm-mono/300.css";
import "@fontsource/dm-mono/400.css";
import "@fontsource/dm-mono/500.css";
import "./globals.css";
import { getSession } from "@/lib/supabase-server";
import { AuthProvider } from "@/context/AuthContext";
import AppShell from "@/components/AppShell";
import { ToastProvider } from "@/components/Toast";

export const metadata: Metadata = {
  title: "IT Asset Desk — ISIBAG",
  description: "IT Asset Management by ISIBAG",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();

  return (
    <html lang="en">
      <body className="bg-stone-50">
        {user ? (
          <AuthProvider
            user={{
              userId: user.id,
              email: user.email ?? "",
              name:
                user.user_metadata?.full_name ??
                user.email?.split("@")[0] ??
                "User",
              role:
                user.app_metadata?.role === "admin" ? "admin" : "viewer",
              isAdmin: user.app_metadata?.role === "admin",
            }}
          >
            <ToastProvider>
              <AppShell>{children}</AppShell>
            </ToastProvider>
          </AuthProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
