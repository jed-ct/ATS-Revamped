import type { Metadata } from "next";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/global.css";
import "@/styles/modals.css";
import "@/styles/news.css";
import "@/styles/database.css";
import "@/styles/read-news.css";

export const metadata: Metadata = {
  title: "ARO News",
  icons: { icon: "/assets/up-logo.png" },
};

export default function ArticleRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
