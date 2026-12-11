import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { GalleryAlbumsView } from "@/features/gallery/GalleryAlbumsView";

export default function PublicGalleryPage() {
  return (
    <RouteShell isAdmin={false}>
      <GalleryAlbumsView isAdmin={false} />
    </RouteShell>
  );
}
