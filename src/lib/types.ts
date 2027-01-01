export interface PublicUserDTO {
  id: string;
  name: string;
  username: string;
  city: string;
  avatarInitials: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  idVerified: boolean;
  aadhaarVerified: boolean;
  aadhaarLast4?: string | null;
  idReviewStatus?: string;
  idReviewNote?: string | null;
  idProofType?: string | null;
  isAdmin: boolean;
  accountType: string;
  responseRate: number;
  dealsCount: number;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface ListingDTO {
  id: string;
  sellerId: string;
  seller: PublicUserDTO;
  title: string;
  description: string;
  category: string;
  deviceType?: string;
  brand: string;
  model: string;
  storage: string;
  ram: string;
  color?: string;
  catalogBrandId?: string | null;
  catalogModelId?: string | null;
  catalogVariantId?: string | null;
  customEntry?: boolean;
  purchaseYear: number;
  categorySpecs: Record<string, string>;
  priceInr: number;
  fairLowInr: number;
  fairHighInr: number;
  priceVerdict: string;
  negotiable: boolean;
  conditionGrade: string;
  batteryHealth: number | null;
  billAvailable: boolean;
  billUrl: string | null;
  boxAvailable: boolean;
  warrantyActive: boolean;
  warrantyNote: string;
  imeiMasked: string;
  imeiChecked: boolean;
  screenCondition: string;
  bodyCondition: string;
  portsOk: boolean;
  previousRepairs: boolean;
  defectsNote: string;
  endUserDeclared: boolean;
  city: string;
  locality: string;
  meetupZone: string;
  photos: string[];
  status: string;
  approvalStatus: string;
  moderationNote: string;
  dealerFlagScore: number;
  spamFlags: string[];
  viewsCount: number;
  likesCount: number;
  reportsCount: number;
  isSaved: boolean;
  bumpedAt: string;
  createdAt: string;
}

export interface MessageDTO {
  id: string;
  threadId: string;
  senderId: string;
  sender: { id: string; username: string; avatarInitials: string };
  body: string;
  kind: string;
  offerAmountInr: number | null;
  offerStatus: string | null;
  scamFlagged: boolean;
  createdAt: string;
}

export interface ThreadDTO {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  updatedAt: string;
  listing: {
    id: string;
    title: string;
    priceInr: number;
    city: string;
    meetupZone: string;
    photos: string[];
    status: string;
    negotiable?: boolean;
  };
  otherUser: {
    id: string;
    name: string;
    username: string;
    avatarInitials: string;
    emailVerified?: boolean;
    idVerified: boolean;
    aadhaarVerified: boolean;
    responseRate: number;
  };
  lastMessage: MessageDTO | null;
}

export interface ReportDTO {
  id: string;
  listingId: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  reporter: { username: string; name: string };
}
