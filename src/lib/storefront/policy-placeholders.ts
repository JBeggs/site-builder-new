import type { SiteConfig } from '@/lib/site-config';
import type { StorefrontPolicySlug } from './storefront-site';

type PolicyInput = Pick<SiteConfig, 'name' | 'contact'>;

function contactLine(config: PolicyInput): string {
  const bits = [
    config.contact.email ? `Email: ${config.contact.email}` : null,
    config.contact.phone ? `Phone: ${config.contact.phone}` : null,
  ].filter(Boolean);
  return bits.length ? bits.join(' · ') : 'Use the contact details on this site to reach us.';
}

export function defaultPolicyBody(slug: StorefrontPolicySlug, config: PolicyInput): string {
  const shop = config.name;
  const contact = contactLine(config);
  switch (slug) {
    case 'shipping':
      return `# Shipping\n\nWe ship orders from ${shop}. Delivery areas, timing, and any shipping fees are confirmed when you place your order.\n\n${contact}\n\n_Update this page in your owner dashboard with your real shipping policy._`;
    case 'returns':
      return `# Returns & exchanges\n\nIf something isn't right with your order from ${shop}, contact us and we'll work through returns or exchanges fairly.\n\n${contact}\n\n_Add your return window and steps here when you're ready._`;
    case 'faq':
      return `# Frequently asked questions\n\n**How do I place an order?**\nBrowse products, add items to your cart, and complete checkout or send your enquiry.\n\n**How can I reach ${shop}?**\n${contact}\n\n_Add more questions and answers that match your shop._`;
    case 'privacy':
      return `# Privacy policy\n\n${shop} respects your privacy. We use contact and order details only to fulfil orders and respond to enquiries.\n\n${contact}\n\n_Customise this policy with your legal name and data practices._`;
    case 'terms':
      return `# Terms of service\n\nBy using ${shop}'s website you agree to these terms. Product descriptions and prices may change; we aim to keep information accurate.\n\n${contact}\n\n_Add terms your adviser recommends for your business._`;
    default:
      return '';
  }
}

export function policyBodyFromConfig(
  config: SiteConfig,
  slug: StorefrontPolicySlug
): string {
  const stored = config.policyPages?.[slug]?.body;
  if (stored?.trim()) return stored.trim();
  return defaultPolicyBody(slug, config);
}