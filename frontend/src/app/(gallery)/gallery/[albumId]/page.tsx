import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { GalleryAlbumDetailView } from "@/features/gallery/GalleryAlbumDetailView";

export default async function PublicGalleryAlbumPage({
  params,
}: {
  params: Promise<{ albumId: string }>;
}) {
  const { albumId } = await params;
  return (
    <RouteShell isAdmin={false}>
      <GalleryAlbumDetailView albumId={Number.parseInt(albumId, 10) || 0} isAdmin={false} />
    </RouteShell>
  );
}
