/** Owner account dropdown/mobile links (must not hit legacy builder proxy redirects). */
export const STOREFRONT_OWNER_ACCOUNT_MENU = [
  { label: 'Dashboard', href: '/owner' },
  { label: 'Edit site', href: '/owner?tab=editor' },
  { label: 'Products', href: '/products' },
  { label: 'Orders', href: '/owner?tab=orders' },
  { label: 'Settings', href: '/owner?tab=settings' },
] as const;

export const STOREFRONT_OWNER_ACCOUNT_MENU_HREFS = STOREFRONT_OWNER_ACCOUNT_MENU.map(
  (item) => item.href
);