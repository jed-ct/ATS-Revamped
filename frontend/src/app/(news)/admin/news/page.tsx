import type { Metadata } from "next";
import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { NewsListView } from "@/features/news/NewsListView";

export const metadata: Metadata = {
  title: "ARO Admin - News & Featured Alumni",
};

export default function AdminNewsPage() {
  return (
    <RouteShell isAdmin={true}>
      <NewsListView isAdmin={true} />
    </RouteShell>
  );
}
