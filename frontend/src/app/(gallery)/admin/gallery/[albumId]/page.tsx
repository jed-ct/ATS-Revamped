import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { GalleryAlbumDetailView } from "@/features/gallery/GalleryAlbumDetailView";

export default async function AdminGalleryAlbumPage({
  params,
}: {
  params: Promise<{ albumId: string }>;
}) {
  const { albumId } = await params;
  return (
    <RouteShell isAdmin={true}>
      <GalleryAlbumDetailView albumId={Number.parseInt(albumId, 10) || 0} isAdmin={true} />
    </RouteShell>
  );
}
