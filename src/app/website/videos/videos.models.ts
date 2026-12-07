export const VIDEO_CATEGORIES = [
  'press_conference',
  'interview',
  'campaign',
  'event',
  'other',
] as const;

export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];

export type VideoSource = 'youtube' | 'tiktok';

export interface PublicVideo {
  _id: string;
  title: string;
  url: string;
  source: VideoSource;
  externalId: string;
  category: VideoCategory;
  createdAt: string;
}

export interface VideoPage {
  data: PublicVideo[];
  total: number;
  hasMore: boolean;
}

export interface VideoQuery {
  page?: number;
  limit?: number;
  category?: VideoCategory;
}

export const VIDEO_CATEGORY_LABELS: Record<VideoCategory, string> = {
  press_conference: 'VIDEO_CAT_PRESS_CONFERENCE',
  interview: 'VIDEO_CAT_INTERVIEW',
  campaign: 'VIDEO_CAT_CAMPAIGN',
  event: 'VIDEO_CAT_EVENT',
  other: 'VIDEO_CAT_OTHER',
};

// The player address for a video. YouTube's no-cookie domain keeps
// visitors from being tracked until they press play.
export function embedUrl(video: Pick<PublicVideo, 'source' | 'externalId'>): string {
  const id = encodeURIComponent(video.externalId);
  return video.source === 'tiktok'
    ? `https://www.tiktok.com/embed/v2/${id}`
    : `https://www.youtube-nocookie.com/embed/${id}`;
}
