import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { AnalyticsView } from "@/features/analytics/AnalyticsView";

export default function PublicAnalyticsPage() {
  return (
    <RouteShell isAdmin={false}>
      <AnalyticsView isAdmin={false} />
    </RouteShell>
  );
}
