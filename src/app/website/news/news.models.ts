export interface StrapiImageFormat {
  url: string;
  width?: number;
  height?: number;
}

export interface StrapiMedia {
  id?: number;
  documentId?: string;
  url?: string;
  width?: number;
  height?: number;
  alternativeText?: string;
  caption?: string;
  formats?: {
    thumbnail?: StrapiImageFormat;
    small?: StrapiImageFormat;
    medium?: StrapiImageFormat;
    large?: StrapiImageFormat;
  };
  attributes?: {
    url: string;
    width?: number;
    height?: number;
    alternativeText?: string;
    caption?: string;
    formats?: {
      thumbnail?: StrapiImageFormat;
      small?: StrapiImageFormat;
      medium?: StrapiImageFormat;
      large?: StrapiImageFormat;
    };
  };
}

export interface NewsArticle {
  id: number;
  documentId?: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  category?: string;
  publishedAt: string;
  createdAt?: string;
  updatedAt?: string;
  /** CMS overrides for the system timestamps (merged into the fields above by NewsService). */
  displayPublishedAt?: string | null;
  displayCreatedAt?: string | null;
  displayUpdatedAt?: string | null;
  author?: string;
  isFeatured?: boolean;
  coverImage?: StrapiMedia | { data?: StrapiMedia };
  imageGallery?: StrapiMedia[] | { data?: StrapiMedia[] };
  externalLinks?: string[];
  attributes?: {
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    category?: string;
    publishedAt: string;
    createdAt?: string;
    updatedAt?: string;
    displayPublishedAt?: string | null;
    displayCreatedAt?: string | null;
    displayUpdatedAt?: string | null;
    author?: string;
    isFeatured?: boolean;
    coverImage?: { data?: StrapiMedia } | StrapiMedia;
    imageGallery?: StrapiMedia[] | { data?: StrapiMedia[] };
    externalLinks?: string[];
  };
}

export interface StrapiMetaPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface StrapiListResponse<T> {
  data: T[];
  meta?: {
    pagination?: StrapiMetaPagination;
  };
}

export interface StrapiSingleResponse<T> {
  data: T;
  meta?: unknown;
}

export type NewsCategoryType = 'all' | 'announcements' | 'press' | 'events' | 'general';
