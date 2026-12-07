import { loadSiteConfigFromDisk } from './load-site-config';
import { mergeIntegrationsSettings } from '@/lib/site-config-commerce';
import { mockApiEnabled, mockBackend } from './mock-backend';

export async function subscribeNewsletter(input: { email: string; name?: string }) {
  const config = await loadSiteConfigFromDisk();
  const integrations = mergeIntegrationsSettings(config?.integrations);
  const provider = integrations.newsletterProvider;

  if (provider === 'none') {
    if (mockApiEnabled()) {
      mockBackend.storeNewsletterSubscribe(input.email);
      return;
    }
    throw new Error('Newsletter is not enabled. Choose a provider in owner settings.');
  }

  if (provider === 'backend') {
    const base = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
    const slug = config?.companySlug;
    const res = await fetch(`${base}/v1/newsletter/public/${slug}/subscribe/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: input.email, name: input.name }),
    });
    if (!res.ok) {
      throw new Error('Backend newsletter endpoint not available yet — see docs/BACKEND_COMMERCE.md');
    }
    return;
  }

  if (provider === 'brevo') {
    const key = process.env.BREVO_API_KEY;
    const listId = process.env.BREVO_LIST_ID;
    if (!key || !listId) throw new Error('BREVO_API_KEY and BREVO_LIST_ID are required');
    const res = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'api-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: input.email,
        attributes: input.name ? { FIRSTNAME: input.name } : undefined,
        listIds: [Number(listId)],
        updateEnabled: true,
      }),
    });
    if (!res.ok) throw new Error('Brevo subscribe failed');
    return;
  }

  if (provider === 'mailchimp') {
    const key = process.env.MAILCHIMP_API_KEY;
    const audience = process.env.MAILCHIMP_AUDIENCE_ID;
    if (!key || !audience) throw new Error('MAILCHIMP_API_KEY and MAILCHIMP_AUDIENCE_ID are required');
    const dc = key.split('-')[1];
    const res = await fetch(
      `https://${dc}.api.mailchimp.com/3.0/lists/${audience}/members`,
      {
        method: 'POST',
        headers: {
          Authorization: `apikey ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email_address: input.email,
          status: 'subscribed',
          merge_fields: input.name ? { FNAME: input.name } : undefined,
        }),
      }
    );
    if (!res.ok && res.status !== 400) throw new Error('Mailchimp subscribe failed');
  }
}