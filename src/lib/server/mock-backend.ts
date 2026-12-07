import { randomUUID } from 'crypto';
import { BackendApiError } from './backend-api-error';

const mockCompany = {
  id: '00000000-0000-4000-8000-000000000101',
  slug: 'demo-bakery',
  name: 'Sunrise Bakery',
  email: 'hello@sunrisebakery.test',
  phone: '+27 21 555 0101',
  description: 'Fresh bread and pastries baked daily.',
  brand_color: '#D97706',
  logo_url: 'https://placehold.co/200x200/png?text=SB',
  address_street: '12 Main Road',
  address_city: 'Cape Town',
  address_country: 'ZA',
};

let mockProducts: {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  status: 'active';
  in_stock: boolean;
  featured: boolean;
}[] = [];

let categoryId = '00000000-0000-4000-8000-000000000201';
const registeredEmails = new Set<string>();

export function mockApiEnabled(): boolean {
  return process.env.MOCK_API === 'true' || process.env.NEXT_PUBLIC_MOCK_API === 'true';
}

function scenario(): string {
  return process.env.MOCK_AUTH_SCENARIO || 'happy';
}

export const mockBackend = {
  async register(input?: { email?: string }) {
    const email = input?.email || 'owner@example.com';
    if (
      scenario() === 'duplicate' ||
      scenario() === 'wrong_password_existing' ||
      registeredEmails.has(email)
    ) {
      throw new BackendApiError({
        status: 400,
        code: 'registration_failed',
        userMessage: 'Username already exists',
      });
    }
    if (scenario() === 'pending_approval') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — pending approval',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: false,
        pending_approval: true,
      };
    }
    if (scenario() === 'verify_required') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — verify email',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: true,
        pending_approval: false,
      };
    }
    registeredEmails.add(email);
    const autoApprove = Boolean(process.env.SITE_BUILDER_REGISTRATION_SECRET);
    return {
      message: 'Registered (mock)',
      user: { id: 1, email, is_owner: true },
      company: mockCompany,
      email_verification_required: !autoApprove,
      pending_approval: false,
      access: autoApprove ? 'mock-access' : undefined,
      refresh: autoApprove ? 'mock-refresh' : undefined,
    };
  },
  checkRegistrationEmail(email: string) {
    if (
      registeredEmails.has(email) ||
      scenario() === 'wrong_password_existing' ||
      scenario() === 'duplicate'
    ) {
      return { registered: true, status: 'existing_can_link' };
    }
    return { registered: false, status: 'available' };
  },
  async login(email: string) {
    if (scenario() === 'verify_required' || registeredEmails.has(email)) {
      throw new BackendApiError({
        status: 403,
        code: 'email_not_verified',
        userMessage: 'Please verify your email before signing in.',
      });
    }
    if (scenario() === 'wrong_password' || scenario() === 'wrong_password_existing') {
      throw new BackendApiError({
        status: 401,
        code: 'invalid_credentials',
        userMessage: 'Invalid username or password',
      });
    }
    return {
      access: 'mock-access',
      refresh: 'mock-refresh',
      user: { id: 1, email, is_owner: true },
      company: { id: mockCompany.id, slug: mockCompany.slug },
    };
  },
  async getCompany() {
    return mockCompany;
  },
  async patchCompany(patch: Record<string, unknown>) {
    Object.assign(mockCompany, patch);
    return mockCompany;
  },
  async createCategory(name: string) {
    categoryId = randomUUID();
    return { id: categoryId, slug: name.toLowerCase().replace(/\s+/g, '-'), name };
  },
  async patchProduct(
    productId: string,
    patch: Partial<{ name: string; description: string; price: string }>
  ) {
    const product = mockProducts.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    Object.assign(product, patch);
    return product;
  },
  async createProduct(data: {
    name: string;
    description: string;
    price: string;
    image: string;
    category: string;
  }) {
    const id = randomUUID();
    const product = {
      id,
      slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: data.name,
      description: data.description,
      price: data.price,
      image: data.image || 'https://placehold.co/600x600/png?text=Product',
      category: data.category,
      status: 'active' as const,
      in_stock: true,
      featured: false,
    };
    mockProducts.push(product);
    return product;
  },
  async publicProducts(slug: string) {
    if (slug !== mockCompany.slug) return [];
    return mockProducts;
  },
  async publicCategories(slug: string) {
    if (slug !== mockCompany.slug) return [];
    return [{ id: categoryId, slug: 'shop', name: 'Shop' }];
  },
  articles: [] as {
    id: string;
    slug: string;
    title: string;
    excerpt?: string;
    content: string;
    status: string;
  }[],

  async createArticle(body: {
    title: string;
    content: string;
    excerpt?: string;
    status: string;
  }) {
    const row = {
      id: randomUUID(),
      slug: body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: body.title,
      excerpt: body.excerpt,
      content: body.content,
      status: body.status,
    };
    this.articles.push(row);
    return row;
  },

  listArticles() {
    return this.articles.filter((a) => a.status === 'published');
  },

  resetForTests() {
    mockProducts = [];
    registeredEmails.clear();
    this.articles = [];
  },
};