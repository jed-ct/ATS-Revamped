import type { Metadata } from "next";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/global.css";
import "@/styles/modals.css";
import "@/styles/gallery.css";
import "@/styles/dropzone-compat.css";

export const metadata: Metadata = {
  title: "ARO - Gallery",
  icons: { icon: "/assets/up-logo.png" },
};

export default function GalleryRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
