import type { Metadata } from "next";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/global.css";
import "@/styles/login.css";

export const metadata: Metadata = {
  title: "Admin Login - Alumni Relations Office",
  icons: { icon: "/assets/up-logo.png" },
};

export default function AuthRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
