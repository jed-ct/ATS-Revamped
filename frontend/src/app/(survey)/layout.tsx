import type { Metadata } from "next";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/global.css";
import "@/styles/modals.css";
import "@/styles/survey.css";
import "tom-select/dist/css/tom-select.default.min.css";

export const metadata: Metadata = {
  title: "ARO - Take the Survey!",
  icons: { icon: "/assets/up-logo.png" },
};

export default function SurveyRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
