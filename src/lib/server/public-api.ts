import type { Category, Product } from '@/lib/types';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { normalizeApiList } from './normalize-api-list';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

async function fetchJsonList<T>(path: string): Promise<T[]> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data: unknown = await res.json().catch(() => null);
    return normalizeApiList<T>(data);
  } catch {
    return [];
  }
}

export async function fetchPublicProducts(slug: string): Promise<Product[]> {
  if (mockApiEnabled()) {
    const rows = await mockBackend.publicProducts(slug);
    return normalizeApiList<Product>(rows);
  }
  return fetchJsonList<Product>(`/v1/public/${slug}/products/`);
}

export async function fetchPublicCategories(slug: string): Promise<Category[]> {
  if (mockApiEnabled()) {
    const rows = await mockBackend.publicCategories(slug);
    return normalizeApiList<Category>(rows);
  }
  return fetchJsonList<Category>(`/v1/public/${slug}/categories/`);
}