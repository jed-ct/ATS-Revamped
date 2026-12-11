import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { SurveyView } from "@/features/survey/SurveyView";

export default function SurveyPage() {
  return (
    <RouteShell isAdmin={false}>
      <SurveyView />
    </RouteShell>
  );
}
