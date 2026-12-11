import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { ReadNewsView } from "@/features/news/ReadNewsView";

export default async function PublicReadNewsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <RouteShell isAdmin={false}>
      <ReadNewsView articleId={Number.parseInt(id, 10) || 0} isAdmin={false} />
    </RouteShell>
  );
}
