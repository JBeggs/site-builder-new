import { STOREFRONT_OWNER_PRIMARY_NAV } from '@/lib/storefront/storefront-owner-nav';

/** Owner account dropdown/mobile links (subset of primary nav — excludes Back to store). */
export const STOREFRONT_OWNER_ACCOUNT_MENU = STOREFRONT_OWNER_PRIMARY_NAV.filter(
  (item) => item.id !== 'store'
).map((item) => ({ label: item.label, href: item.href }));

export const STOREFRONT_OWNER_ACCOUNT_MENU_HREFS = STOREFRONT_OWNER_ACCOUNT_MENU.map(
  (item) => item.href
);