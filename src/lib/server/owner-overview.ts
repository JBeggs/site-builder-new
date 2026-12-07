import { mockApiEnabled, mockBackend } from './mock-backend';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export async function publicApiCountProducts(companySlug: string): Promise<number> {
  if (mockApiEnabled()) {
    const list = await mockBackend.publicProducts(companySlug);
    return list.length;
  }
  const res = await fetch(`${API_BASE_URL}/v1/products/?company_slug=${encodeURIComponent(companySlug)}`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) return 0;
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.results || [];
  return list.length;
}