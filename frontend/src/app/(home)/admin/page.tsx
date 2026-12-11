import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { HomeView } from "@/features/home/HomeView";

export default function AdminHomePage() {
  return (
    <RouteShell isAdmin={true}>
      <HomeView isAdmin={true} />
    </RouteShell>
  );
}
