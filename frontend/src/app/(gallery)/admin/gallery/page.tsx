import React from "react";
import { RouteShell } from "@/components/layout/RouteShell";
import { GalleryAlbumsView } from "@/features/gallery/GalleryAlbumsView";

export default function AdminGalleryPage() {
  return (
    <RouteShell isAdmin={true}>
      <GalleryAlbumsView isAdmin={true} />
    </RouteShell>
  );
}
