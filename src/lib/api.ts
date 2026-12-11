import type {
  AuthTokens,
  LoginResponse,
  RegisterData,
  RegisterResponse,
  Company,
  CompanyUpdatePayload,
  Product,
  ProductCreatePayload,
  ProductImageUpload,
  Category,
  Media,
} from './types';
import { refreshAccessToken } from '@/lib/auth/refresh-access-token';
import { notifyAuthSessionExpired } from './auth-events';
import { storeAuthSessionMeta, clearAuthSessionMeta } from './auth-session';
import { getCustomerSession, getCustomerTokens } from '@/lib/customer-auth/storage';
import { resolveOwnerApiCredentials } from '@/lib/owner-api-session';
import {
  clearOwnerAuthSession,
  persistOwnerAuthTokens,
  readLegacyAuthTokens,
  readOwnerRefreshTokens,
} from '@/lib/owner/owner-auth-tokens';
import { builtinStorefrontDemoProducts } from '@/lib/storefront/builtin-storefront-products';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export class ApiError extends Error {
  status: number;
  data?: unknown;
  endpoint: string;

  constructor(message: string, status: number, data?: unknown, endpoint = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.endpoint = endpoint;
  }
}

function getStoredTokens(): AuthTokens | null {
  return readOwnerRefreshTokens();
}

function storeTokens(tokens: AuthTokens): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('auth_tokens', JSON.stringify(tokens));
}

function clearTokens(): void {
  clearOwnerAuthSession();
}

function getStoredCompanyId(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    resolveOwnerApiCredentials({
      customerTokens: getCustomerTokens(),
      customerSession: getCustomerSession(),
      authTokens: readLegacyAuthTokens(),
      legacyCompanyId: localStorage.getItem('company_id'),
    }).companyId ?? null
  );
}

/** For tests and owner UI that build fetch headers manually. */
export function getOwnerApiCredentials(): { access: string | null; companyId: string | null } {
  if (typeof window === 'undefined') {
    return { access: null, companyId: null };
  }
  return resolveOwnerApiCredentials({
    customerTokens: getCustomerTokens(),
    customerSession: getCustomerSession(),
    authTokens: readLegacyAuthTokens(),
    legacyCompanyId: localStorage.getItem('company_id'),
  });
}

function storeCompanyId(companyId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('company_id', companyId);
}

/** Persist owner/dashboard API tokens after tenant storefront sign-in. */
export function persistOwnerLoginSession(response: LoginResponse): void {
  storeTokens({ access: response.access, refresh: response.refresh });
  if (response.company?.id) {
    storeCompanyId(response.company.id);
  }
  const isOwner = Boolean(response.user?.is_owner ?? response.company?.is_owner);
  storeAuthSessionMeta({
    isCompanyOwner: isOwner,
    profileRole: response.profile?.role ?? null,
    isStaff: response.user?.is_staff,
    isSuperuser: response.user?.is_superuser,
  });
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
  requiresAuth = true
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (requiresAuth) {
    const tokens = getStoredTokens();
    if (tokens?.access) {
      headers['Authorization'] = `Bearer ${tokens.access}`;
    }
    const companyId = getStoredCompanyId();
    if (companyId) {
      headers['X-Company-Id'] = companyId;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401 && requiresAuth) {
    const tokens = getStoredTokens();
    if (tokens?.refresh) {
      try {
        const refreshed = await refreshAccessToken(tokens.refresh);
        persistOwnerAuthTokens(refreshed);
        headers['Authorization'] = `Bearer ${refreshed.access}`;
        const retryResponse = await fetch(url, { ...options, headers });
        if (!retryResponse.ok) {
          const data = await retryResponse.json().catch(() => ({}));
          throw new ApiError(
            data.detail || 'Request failed',
            retryResponse.status,
            data,
            endpoint
          );
        }
        return retryResponse.json() as Promise<T>;
      } catch {
        clearTokens();
        notifyAuthSessionExpired();
        throw new ApiError('Session expired', 401, undefined, endpoint);
      }
    }
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    const message =
      (typeof data.error === 'string' ? data.error : null) ||
      (typeof data.detail === 'string' ? data.detail : null) ||
      'Request failed';
    throw new ApiError(message, response.status, data, endpoint);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as { data?: T[]; results?: T[] };
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.results)) return obj.results;
  }
  return [];
}

function unwrapData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export const auth = {
  async login(email: string, password: string): Promise<LoginResponse> {
    if (mockPublicEnabled()) {
      const response: LoginResponse = {
        access: 'mock-access',
        refresh: 'mock-refresh',
        user: { id: 1, email, is_owner: true },
        company: {
          id: '00000000-0000-4000-8000-000000000101',
          slug: 'demo-bakery',
          name: 'Sunrise Bakery',
          is_owner: true,
        } as Company,
      };
      storeTokens({ access: response.access, refresh: response.refresh });
      storeCompanyId(response.company!.id);
      storeAuthSessionMeta({ isCompanyOwner: true, profileRole: null });
      return response;
    }
    const response = await fetchApi<LoginResponse>(
      '/auth/login/',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false
    );
    storeTokens({ access: response.access, refresh: response.refresh });
    if (response.company?.id) {
      storeCompanyId(response.company.id);
    }
    const isOwner = Boolean(
      response.user?.is_owner ?? response.company?.is_owner
    );
    storeAuthSessionMeta({
      isCompanyOwner: isOwner,
      profileRole: response.profile?.role ?? null,
      isStaff: response.user?.is_staff,
      isSuperuser: response.user?.is_superuser,
    });
    return response;
  },

  async register(data: RegisterData): Promise<RegisterResponse> {
    const username = data.email
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .slice(0, 120);
    const payload = {
      username: username || `user_${Date.now()}`,
      email: data.email,
      password: data.password,
      password_confirm: data.password2,
      first_name: data.first_name || '',
      last_name: data.last_name || '',
      company_name: data.company_name,
      company_email: data.company_email || data.email,
    };

    const response = await fetchApi<RegisterResponse>(
      '/auth/register/',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false
    );

    if (response.access && response.refresh) {
      storeTokens({ access: response.access, refresh: response.refresh });
    }
    if (response.company?.id) {
      storeCompanyId(response.company.id);
    }
    storeAuthSessionMeta({
      isCompanyOwner: true,
      profileRole: response.profile?.role ?? 'business_owner',
    });
    return response;
  },

  async checkEmail(email: string): Promise<{ exists: boolean; has_company: boolean }> {
    return fetchApi(
      '/auth/check-registration-email/',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
      false
    );
  },

  async resendVerification(): Promise<{ message: string }> {
    return fetchApi('/auth/resend-verification/', { method: 'POST' });
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    return fetchApi(
      '/auth/password-reset/request/',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
      false
    );
  },

  logout(): void {
    clearTokens();
  },

  isAuthenticated(): boolean {
    return !!getStoredTokens()?.access;
  },

  getTokens: getStoredTokens,
  storeTokens,
  storeCompanyId,
};

export const companies = {
  async list(): Promise<Company[]> {
    const response = await fetchApi<{ results: Company[] }>('/v1/companies/');
    return response.results || [];
  },

  async get(id: string): Promise<Company> {
    return fetchApi(`/v1/companies/${id}/`);
  },

  async getCurrent(): Promise<Company> {
    if (mockPublicEnabled()) {
      return {
        id: '00000000-0000-4000-8000-000000000101',
        slug: 'demo-bakery',
        name: 'Sunrise Bakery',
        email: 'hello@sunrisebakery.test',
        is_owner: true,
      } as Company;
    }
    const response = await fetchApi<
      Company | { success?: boolean; data?: Company }
    >('/v1/companies/me/');
    if (
      response &&
      typeof response === 'object' &&
      'data' in response &&
      response.data
    ) {
      return response.data;
    }
    return response as Company;
  },

  async update(id: string, data: CompanyUpdatePayload): Promise<Company> {
    return fetchApi(`/v1/companies/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
};

export const products = {
  async list(params?: { category?: string; status?: string; search?: string }): Promise<Product[]> {
    if (mockPublicEnabled() && typeof window !== 'undefined') {
      const { ownerFetch } = await import('@/lib/owner/owner-fetch');
      const res = await ownerFetch('/api/owner/catalog');
      const payload = (await res.json()) as { products?: Product[]; error?: string };
      if (!res.ok) {
        throw new ApiError(payload.error || 'Could not load products', res.status, payload);
      }
      let rows = payload.products ?? [];
      if (params?.status) rows = rows.filter((p) => p.status === params.status);
      if (params?.category) rows = rows.filter((p) => p.category === params.category);
      if (params?.search) {
        const q = params.search.toLowerCase();
        rows = rows.filter((p) => p.name.toLowerCase().includes(q));
      }
      return rows;
    }
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);
    const query = searchParams.toString();
    const response = await fetchApi<unknown>(`/v1/products/${query ? `?${query}` : ''}`);
    return unwrapList<Product>(response);
  },

  async get(id: string): Promise<Product> {
    if (mockPublicEnabled() && typeof window !== 'undefined') {
      const list = await products.list();
      const found = list.find((p) => p.id === id);
      if (!found) throw new ApiError('Product not found', 404);
      return found;
    }
    const response = await fetchApi<unknown>(`/v1/products/${id}/`);
    return unwrapData<Product>(response);
  },

  async create(data: ProductCreatePayload): Promise<Product> {
    if (typeof window !== 'undefined') {
      const tokens = getStoredTokens();
      const companyId = getStoredCompanyId();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      const { ownerFetch } = await import('@/lib/owner/owner-fetch');
      const response = await ownerFetch('/api/owner/products', {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new ApiError(
          (payload as { error?: string }).error || 'Could not create product',
          response.status,
          payload
        );
      }
      return unwrapData<Product>((payload as { product?: Product }).product ?? payload);
    }
    const response = await fetchApi<unknown>('/v1/products/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrapData<Product>(response);
  },

  async update(id: string, data: Partial<ProductCreatePayload>): Promise<Product> {
    const gallery = data.images?.length
      ? data.images
      : data.image
        ? [data.image]
        : undefined;
    const body = {
      ...data,
      ...(gallery
        ? { image: gallery[0], images: gallery }
        : {}),
    };
    const response = await fetchApi<unknown>(`/v1/products/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return unwrapData<Product>(response);
  },

  async delete(id: string): Promise<void> {
    await fetchApi(`/v1/products/${id}/`, { method: 'DELETE' });
  },
};

export const productImages = {
  async upload(file: File): Promise<ProductImageUpload> {
    if (
      mockPublicEnabled() &&
      typeof window !== 'undefined' &&
      process.env.NEXT_PUBLIC_E2E_TEST_HELPERS === 'true'
    ) {
      const tokens = getStoredTokens();
      const companyId = getStoredCompanyId();
      const headers: Record<string, string> = {};
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/test/e2e/product-image-upload', {
        method: 'POST',
        headers,
        body: formData,
      });
      if (!response.ok) {
        throw new ApiError(
          `Backend returned ${response.status} for /api/test/e2e/product-image-upload.`,
          response.status,
          {}
        );
      }
      return (await response.json()) as ProductImageUpload;
    }
    if (mockPublicEnabled() && typeof window !== 'undefined') {
      const id = `mock-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const url = `https://placehold.co/600x600/png?text=${encodeURIComponent(file.name.slice(0, 12))}`;
      return { id, url, thumbnail_url: url };
    }
    const tokens = getStoredTokens();
    const companyId = getStoredCompanyId();
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
    if (companyId) headers['X-Company-Id'] = companyId;

    const response = await fetch(`${API_BASE_URL}/v1/products/images/upload/`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const uploadPath = '/v1/products/images/upload/';
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      throw new ApiError(
        `Backend returned ${response.status} for ${uploadPath}.`,
        response.status,
        data,
        uploadPath
      );
    }

    const payload = (await response.json()) as { data?: ProductImageUpload };
    const row = unwrapData<ProductImageUpload>(payload);
    return { id: row.id, url: row.url, thumbnail_url: row.thumbnail_url };
  },
};

export const categories = {
  async list(): Promise<Category[]> {
    if (mockPublicEnabled() && typeof window !== 'undefined') {
      const { ownerFetch } = await import('@/lib/owner/owner-fetch');
      const res = await ownerFetch('/api/owner/catalog');
      const payload = (await res.json()) as { categories?: Category[]; error?: string };
      if (!res.ok) {
        throw new ApiError(payload.error || 'Could not load categories', res.status, payload);
      }
      return payload.categories ?? [];
    }
    const response = await fetchApi<unknown>('/v1/categories/');
    return unwrapList<Category>(response);
  },

  async create(data: { name: string; description?: string; slug?: string }): Promise<Category> {
    const response = await fetchApi<unknown>('/v1/categories/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrapData<Category>(response);
  },
};

/** Matches news.models.Media.MEDIA_TYPE_CHOICES — required by MediaSerializer on POST. */
function inferMediaType(file: File): Media['media_type'] {
  const type = file.type.toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  return 'document';
}

export const media = {
  async upload(file: File): Promise<Media> {
    const tokens = getStoredTokens();
    const companyId = getStoredCompanyId();
    
    const formData = new FormData();
    formData.append('file', file);
    // MediaSerializer requires media_type (news/models.py MEDIA_TYPE_CHOICES).
    formData.append('media_type', inferMediaType(file));

    const headers: Record<string, string> = {};
    if (tokens?.access) {
      headers['Authorization'] = `Bearer ${tokens.access}`;
    }
    if (companyId) {
      headers['X-Company-Id'] = companyId;
    }

    const response = await fetch(`${API_BASE_URL}/news/media/`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      const fieldErrors =
        data.error && typeof data.error === 'object'
          ? (data.error as Record<string, unknown>)
          : data;
      const firstFieldMessage = Object.values(fieldErrors).find(
        (v) => Array.isArray(v) && v.length > 0
      ) as string[] | undefined;
      const message =
        (typeof data.detail === 'string' ? data.detail : null) ||
        (firstFieldMessage ? firstFieldMessage[0] : null) ||
        'Upload failed';
      throw new ApiError(message, response.status, data);
    }

    return response.json();
  },

  async list(): Promise<Media[]> {
    const response = await fetchApi<{ results: Media[] }>('/news/media/');
    return response.results || [];
  },
};

function mockPublicEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MOCK_API === 'true';
}

export const publicApi = {
  async getCompanySeo(slug: string): Promise<Company> {
    return fetchApi(`/v1/public/${slug}/company/seo/`, {}, false);
  },

  async getProducts(slug: string): Promise<Product[]> {
    if (mockPublicEnabled()) return builtinStorefrontDemoProducts();
    const response = await fetchApi<unknown>(`/v1/public/${slug}/products/`, {}, false);
    return unwrapList<Product>(response);
  },

  async getCategories(slug: string): Promise<Category[]> {
    if (mockPublicEnabled()) return [{ id: 'shop', slug: 'shop', name: 'Shop' }];
    const response = await fetchApi<unknown>(`/v1/public/${slug}/categories/`, {}, false);
    return unwrapList<Category>(response);
  },
};
