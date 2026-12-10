// A picture of an article, saved by sdl-backend in two sizes: `url` (up to
// 1920 px) and `thumb` (up to 800 px). Paths start with /uploads/news/.
export interface NewsImage {
  url: string;
  thumb: string;
  width: number;
  height: number;
}

// An article from sdl-backend (/api/news), in the requested language. List
// entries leave out `content`, `gallery` and `externalLinks`.
export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  coverImage: NewsImage | null;
  gallery?: NewsImage[];
  externalLinks?: string[];
}

export interface NewsPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface NewsPage {
  data: NewsArticle[];
  meta: { pagination: NewsPagination };
}

export type NewsCategoryType = 'all' | 'announcements' | 'press' | 'events' | 'general';
