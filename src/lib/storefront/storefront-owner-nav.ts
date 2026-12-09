/** Primary owner hub navigation (bookmarkable URLs). */
export type StorefrontOwnerNavId =
  | 'dashboard'
  | 'editor'
  | 'products'
  | 'add-product'
  | 'orders'
  | 'leads'
  | 'settings'
  | 'store';

export const STOREFRONT_OWNER_PRIMARY_NAV: ReadonlyArray<{
  id: StorefrontOwnerNavId;
  label: string;
  href: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', href: '/owner?tab=overview' },
  { id: 'editor', label: 'Edit site', href: '/owner?tab=editor' },
  { id: 'products', label: 'Products', href: '/products' },
  { id: 'add-product', label: 'Add product', href: '/products/new' },
  { id: 'orders', label: 'Orders', href: '/owner?tab=orders' },
  { id: 'leads', label: 'Leads', href: '/owner?tab=leads' },
  { id: 'settings', label: 'Settings', href: '/owner?tab=settings' },
  { id: 'store', label: 'Back to store', href: '/' },
];

export function resolveStorefrontOwnerNavId(pathname: string, tab: string | null): StorefrontOwnerNavId {
  if (pathname === '/products/new') return 'add-product';
  if (pathname.startsWith('/products/edit/')) return 'products';
  if (pathname === '/products') return 'products';
  if (pathname === '/owner') {
    switch (tab) {
      case 'editor':
        return 'editor';
      case 'orders':
        return 'orders';
      case 'leads':
        return 'leads';
      case 'settings':
        return 'settings';
      case 'overview':
      default:
        return 'dashboard';
    }
  }
  return 'dashboard';
}