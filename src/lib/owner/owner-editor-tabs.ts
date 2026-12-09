export type OwnerEditorTabId =
  | 'brand'
  | 'pages'
  | 'products'
  | 'blog'
  | 'payments'
  | 'seo'
  | 'extras';

export const OWNER_EDITOR_TABS: Array<{ id: OwnerEditorTabId; label: string }> = [
  { id: 'brand', label: 'Brand' },
  { id: 'pages', label: 'Pages and heroes' },
  { id: 'products', label: 'Products' },
  { id: 'blog', label: 'Blog' },
  { id: 'payments', label: 'Payments and shipping' },
  { id: 'seo', label: 'SEO' },
  { id: 'extras', label: 'Extras' },
];

export type OwnerEditorQuickAction = {
  label: string;
  message: string;
};

export const OWNER_EDITOR_QUICK_BY_TAB: Record<OwnerEditorTabId, OwnerEditorQuickAction[]> = {
  brand: [
    { label: 'Indigo brand colour', message: 'Set brand colour to #4F46E5' },
    { label: 'Modern layout', message: 'Switch layout to modern' },
    { label: 'Minimal layout', message: 'Switch layout to minimal' },
  ],
  pages: [
    { label: 'Refresh home welcome', message: 'Set hero subtitle to: Fresh quality you can trust.' },
    { label: 'Update about story', message: 'Update about: We are a friendly neighbourhood business serving our community.' },
  ],
  products: [{ label: 'Add sample product', message: 'Add product: Sample item, Great starter product, 99' }],
  blog: [
    {
      label: 'Welcome post',
      message: 'Add blog post: Welcome — Thanks for visiting our new site!',
    },
  ],
  payments: [
    { label: 'Enable Yoco checkout', message: 'Enable Yoco and cash payments for checkout' },
    { label: 'Flat-rate shipping R89', message: 'Set flat-rate shipping to R89 and allow collection' },
  ],
  seo: [
    {
      label: 'Homepage meta (AI deploy)',
      message: 'Set SEO site title and meta description for the homepage',
    },
  ],
  extras: [
    { label: 'Cal.com booking', message: 'Set Cal.com booking embed URL on the contact page' },
    { label: 'Newsletter signup', message: 'Enable newsletter signup with Brevo provider' },
  ],
};

export function ownerEditorTabContext(tab: OwnerEditorTabId): string {
  const row = OWNER_EDITOR_TABS.find((t) => t.id === tab);
  return row ? `Owner is working in the "${row.label}" section of the site editor.` : '';
}