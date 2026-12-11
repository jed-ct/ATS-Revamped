import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { DatabaseView } from "@/features/database/DatabaseView";

export default function AdminDatabasePage() {
  return (
    <RouteShell isAdmin={true}>
      <DatabaseView />
    </RouteShell>
  );
}
