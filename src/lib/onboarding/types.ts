import type { StoreLayoutId } from '@/lib/site-config';

export type OnboardingPhase =
  | 'language'
  | 'account_email'
  | 'account_password'
  | 'company_name'
  | 'what_you_sell'
  | 'address'
  | 'contact'
  | 'social'
  | 'brand_colors'
  | 'logo'
  | 'layout'
  | 'products'
  | 'review'
  | 'complete';

export interface DraftProduct {
  localId: string;
  name: string;
  description: string;
  price: string;
  imageDataUrl?: string;
  confirmed: boolean;
}

export interface OnboardingSocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
  website?: string;
}

export interface OnboardingState {
  phase: OnboardingPhase;
  chatLanguage?: string;
  chatLanguageCustom?: string;
  /** After user taps Other — waiting for a typed language name */
  awaitingLanguageName?: boolean;
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  tagline?: string;
  description?: string;
  whatYouSell?: string;
  addressLine?: string;
  contactEmail?: string;
  contactPhone?: string;
  social?: OnboardingSocialLinks;
  brandColor?: string;
  secondaryColor?: string;
  logoDataUrl?: string;
  layout?: StoreLayoutId;
  layoutOptionsOffered?: StoreLayoutId[];
  products: DraftProduct[];
  aboutContent?: string;
  awaitingEmailVerification?: boolean;
  backendCompanyId?: string;
  backendCompanySlug?: string;
  accessToken?: string;
  refreshToken?: string;
  categoryId?: string;
  productRefs?: { id: string; slug: string }[];
}

export const emptyOnboardingState = (): OnboardingState => ({
  phase: 'language',
  products: [],
  layoutOptionsOffered: ['modern', 'classic', 'minimal'],
});

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
}