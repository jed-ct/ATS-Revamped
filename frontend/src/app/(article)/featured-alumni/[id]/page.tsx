import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { ReadAlumniView } from "@/features/news/ReadAlumniView";

export default async function PublicReadAlumniPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <RouteShell isAdmin={false}>
      <ReadAlumniView alumniId={Number.parseInt(id, 10) || 0} isAdmin={false} />
    </RouteShell>
  );
}
