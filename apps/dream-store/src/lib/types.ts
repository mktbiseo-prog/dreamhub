export interface Milestone {
  id: string;
  title: string;
  targetDate: string;
  completed: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  dreamStoryId: string;
  title: string;
  description: string;
  price: number; // cents
  images: string[];
  whyIMadeThis: string;
  category: string;
  productType: string;
}

export interface DreamStory {
  id: string;
  userId: string;
  title: string;
  statement: string;
  coverImage: string;
  videoUrl: string;
  creatorName: string;
  creatorAvatar: string;
  creatorBio: string;
  originStory: string;
  processImages: string[];
  impactStatement: string;
  isFeatured: boolean;
  isStaffPick: boolean;
  creatorStage: string;
  status: "DRAFT" | "PREVIEW" | "ACTIVE" | "ARCHIVED";
  milestones: Milestone[];
  products: Product[];
  supporterCount: number;
  followerCount: number;
  category: string;
  createdAt: string;
}

export interface Supporter {
  id: string;
  name: string;
  avatar: string;
  supportedAt: string;
  amount: number;
  orderCount: number;
}

export interface DreamUpdateView {
  id: string;
  dreamStoryId: string;
  title: string;
  content: string;
  images: string[];
  creatorName: string;
  creatorAvatar: string;
  createdAt: string;
}

export interface DreamCommentView {
  id: string;
  content: string;
  userName: string;
  userAvatar: string;
  userId: string;
  createdAt: string;
}

export interface PollView {
  id: string;
  question: string;
  endsAt: string | null;
  options: { id: string; label: string; voteCount: number }[];
  totalVotes: number;
  userVotedOptionId: string | null;
  createdAt: string;
}

export interface ReviewView {
  id: string;
  productId: string;
  rating: number;
  content: string;
  images: string[];
  buyerName: string;
  buyerAvatar: string;
  buyerId: string;
  createdAt: string;
}

export const CATEGORIES = [
  "All",
  "Art & Craft",
  "Technology",
  "Food & Drink",
  "Education",
  "Social Impact",
  "Fashion & Beauty",
  "Music",
  "Film & Video",
  "Health & Wellness",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const PRODUCT_TYPES = [
  "All Types",
  "Physical Product",
  "Digital Product",
  "Service",
  "Class",
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];

/**
 * CREATOR_STAGES — filter display values.
 * Stored values in DreamStory.creatorStage are lowercase: "early", "growing", "established".
 * The stageMap in stories/[storyId]/page.tsx handles the conversion:
 *   "early" → "Early Dreamer"
 *   "growing" → "Growing Creator"
 *   "established" → "Established Creator"
 * These filter constants use slightly different labels ("Growing" vs "Growing Creator")
 * because they are shorter labels meant for filter pills, not profile display.
 */
export const CREATOR_STAGES = [
  "All Stages",
  "Early Dreamer",
  "Growing",
  "Established",
] as const;

export type CreatorStage = (typeof CREATOR_STAGES)[number];

// Badge helpers
export type SupporterBadge = "Founding Supporter" | "10x Supporter" | "Early Dreamer";

export function getSupporterBadge(orderCount: number, supportedAt: string, storyCreatedAt: string): SupporterBadge | null {
  if (orderCount >= 10) return "10x Supporter";
  const daysSinceCreation = (new Date(supportedAt).getTime() - new Date(storyCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceCreation <= 30) return "Founding Supporter";
  if (orderCount >= 1) return "Early Dreamer";
  return null;
}

export function getCreatorBadge(stats: {
  orderCount: number;
  followerCount: number;
  kycVerified?: boolean;
}): string | null {
  if (stats.orderCount >= 100 && stats.followerCount >= 50) return "Star Maker";
  if (stats.orderCount >= 25) return "Rising Maker";
  if (stats.kycVerified && stats.orderCount >= 5) return "Verified Maker";
  if (stats.kycVerified) return "Verified Creator";
  if (stats.orderCount >= 5) return "Active Maker";
  return null;
}

export type TrustLevel = "none" | "basic" | "verified" | "premium";

export function getTrustLevel(stats: {
  kycVerified: boolean;
  orderCount: number;
  disputeRate: number;
}): TrustLevel {
  if (stats.kycVerified && stats.orderCount >= 25 && stats.disputeRate < 0.02) return "premium";
  if (stats.kycVerified && stats.orderCount >= 5) return "verified";
  if (stats.orderCount >= 1) return "basic";
  return "none";
}
