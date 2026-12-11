import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { HomeView } from "@/features/home/HomeView";

export default function PublicHomePage() {
  return (
    <RouteShell isAdmin={false}>
      <HomeView isAdmin={false} />
    </RouteShell>
  );
}
