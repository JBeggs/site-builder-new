/** Canonical English quick-reply labels (stored values stay English). */

export const NEWS_MAGAZINE_BUSINESS_TYPE = 'News / magazine site' as const;

export const BUSINESS_TYPE_OPTIONS = [
  NEWS_MAGAZINE_BUSINESS_TYPE,
  'Bakery & food',
  'Fashion & retail',
  'Beauty & wellness',
  'Services & consulting',
  'Home & garden',
  'Tech & digital',
  'Other (type yours)',
] as const;

export const BRAND_COLOR_OPTIONS = [
  'Indigo #4F46E5',
  'Green #059669',
  'Amber #D97706',
  'Purple #7C3AED',
  'Rose #E11D48',
  'Custom (type hex)',
] as const;

export const LAYOUT_OPTIONS = [
  'Modern layout',
  'Bold hero layout',
  'Minimal layout',
  'Classic shop layout',
  'Grid showcase layout',
  'Story layout',
] as const;

export const SITE_FEATURE_OPTIONS = [
  'Shop + contact page',
  'Shop + blog',
  'Shop + about story',
  'Cart, checkout & payments',
  'Custom domain',
  'Contact leads inbox',
  'SEO & analytics',
  'Newsletter & Cal.com booking',
  'All of the above',
] as const;

export const PAYMENT_PROVIDER_OPTIONS = [
  'Yoco',
  'PayFast',
  'Both Yoco and PayFast',
  'Decide later',
] as const;

export const SOCIAL_SKIP_OPTION = 'Skip for now';
export const SOCIAL_FACEBOOK_INTENT = 'Add Facebook link';
export const SOCIAL_INSTAGRAM_INTENT = 'Add Instagram link';

export const REVIEW_OPTIONS = ['Jump to review panel', 'Keep chatting'] as const;