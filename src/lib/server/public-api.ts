import type { Category, Product } from '@/lib/types';
import { mockApiEnabled, mockBackend } from './mock-backend';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`Public API ${path} failed`);
  const data = await res.json();
  if (data && typeof data === 'object' && 'results' in data) {
    return (data as { results: T }).results as T;
  }
  return data as T;
}

export async function fetchPublicProducts(slug: string): Promise<Product[]> {
  if (mockApiEnabled()) {
    const rows = await mockBackend.publicProducts(slug);
    return rows as Product[];
  }
  return fetchJson<Product[]>(`/v1/public/${slug}/products/`);
}

export async function fetchPublicCategories(slug: string): Promise<Category[]> {
  if (mockApiEnabled()) {
    const rows = await mockBackend.publicCategories(slug);
    return rows as Category[];
  }
  return fetchJson<Category[]>(`/v1/public/${slug}/categories/`);
}