import type { PaginatedResponse } from "./news";

export interface AlbumPhoto {
  id: number;
  albumId: number;
  imageUrl: string;
  caption: string;
  createdAt: string;
}

export interface AlbumSummary {
  id: number;
  title: string;
  eventDate: string;
  coverImageUrl: string;
  photoCount: number;
  previewPhotos: string[];
  createdAt: string;
}

export interface AlbumDetail {
  id: number;
  title: string;
  eventDate: string;
  coverImageUrl: string;
  createdAt: string;
  photos: AlbumPhoto[];
}

export interface AlbumListResponse extends PaginatedResponse<AlbumSummary> {
  availableYears: number[];
}

export interface AlbumQueryParams {
  q?: string;
  year?: number | "";
  page?: number;
  limit?: number;
}
