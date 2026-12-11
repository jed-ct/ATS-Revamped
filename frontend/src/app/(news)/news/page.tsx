import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { NewsListView } from "@/features/news/NewsListView";

export default function PublicNewsPage() {
  return (
    <RouteShell isAdmin={false}>
      <NewsListView isAdmin={false} />
    </RouteShell>
  );
}
