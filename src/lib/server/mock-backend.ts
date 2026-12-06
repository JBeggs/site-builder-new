import { randomUUID } from 'crypto';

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

export function mockApiEnabled(): boolean {
  return process.env.MOCK_API === 'true' || process.env.NEXT_PUBLIC_MOCK_API === 'true';
}

export const mockBackend = {
  async register() {
    return {
      message: 'Registered (mock)',
      user: { id: 1, email: 'owner@example.com', is_owner: true },
      company: mockCompany,
      email_verification_required: false,
      access: 'mock-access',
      refresh: 'mock-refresh',
    };
  },
  async login(email: string) {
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
  resetForTests() {
    mockProducts = [];
  },
};