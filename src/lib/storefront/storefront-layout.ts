/** Shared horizontal padding and max width for commerce storefront main content. */
export const STOREFRONT_MAIN_CLASS = 'mx-auto w-full max-w-6xl px-4';

export const STOREFRONT_MAIN_PADDED_CLASS = `${STOREFRONT_MAIN_CLASS} py-10`;

export function productGridColumnClass(productCount: number): string {
  if (productCount <= 2) {
    return 'grid grid-cols-1 gap-8 sm:grid-cols-2 sm:max-w-3xl sm:mx-auto';
  }
  return 'grid min-w-0 grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4';
}