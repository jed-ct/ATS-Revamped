export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NewsArticle {
  id: number;
  title: string;
  contentSummary: string;
  content: string;
  imageUrl: string;
  image2: string;
  image3: string;
  createdAt: string;
}

export interface NewsQueryParams {
  q?: string;
  sort?: "newest" | "oldest";
  page?: number;
  limit?: number;
}

export interface NewsMutationPayload {
  title: string;
  createdAt?: string;
  contentSummary: string;
  content: string;
  image?: File | null;
  image2?: File | null;
  image3?: File | null;
}

export type NewsImageSlot = "image_url" | "image_2" | "image_3";

export interface FeaturedAlumnus {
  id: number;
  alumniName: string;
  batchYear?: number | null;
  degreeName: string;
  shortStory: string;
  imageUrl: string;
  createdAt: string;
}

export interface FeaturedAlumniQueryParams {
  q?: string;
  sort?: "newest" | "oldest" | "name_asc" | "name_desc";
  page?: number;
  limit?: number;
}

export interface FeaturedAlumniMutationPayload {
  alumniName: string;
  degreeName?: string;
  shortStory: string;
  image?: File | null;
}
