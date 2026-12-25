export interface AdminLookbook {
  id: number;
  shareSlug: string;
  title: string;
  editionCode: string | null;
  creatorName: string;
  creatorEmail: string | null;
  itemCount: number;
  viewCount: number;
  referralCount: number;
  isPublic: boolean;
  createdAt: string;
}

export interface UpdateLookbookVisibilityPayload {
  isPublic: boolean;
}
