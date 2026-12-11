import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { AnalyticsView } from "@/features/analytics/AnalyticsView";

export default function AdminAnalyticsPage() {
  return (
    <RouteShell isAdmin={true}>
      <AnalyticsView isAdmin={true} />
    </RouteShell>
  );
}
