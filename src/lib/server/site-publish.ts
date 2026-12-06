import { buildSiteConfig } from '@/lib/site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import {
  isGithubRepoConfigured,
  mockPublishFiles,
  publishFilesToMainRepo,
} from './github-single-repo';
import {
  serverCreateCategory,
  serverCreateProduct,
  serverGetCompany,
  serverLogin,
  serverPatchCompany,
  serverRegister,
  serverUploadMedia,
} from './backend-server';
import type { PublishStep } from '@/lib/publish-types';
import { parseSiteConfig } from '@/lib/site-config-schema';

function dataUrlToBuffer(dataUrl: string): { bytes: Buffer; mime: string; name: string } | null {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return {
    mime: m[1],
    bytes: Buffer.from(m[2], 'base64'),
    name: `upload.${m[1].split('/')[1] || 'png'}`,
  };
}

export async function provisionBackendFromOnboarding(state: OnboardingState): Promise<{
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  categoryId: string;
  productRefs: { id: string; slug: string }[];
}> {
  if (!state.email || !state.password || !state.companyName) {
    throw new Error('Account email, password, and company name are required');
  }

  let accessToken = state.accessToken;
  let companyId = state.backendCompanyId;

  if (!accessToken) {
    try {
      const reg = await serverRegister({
        email: state.email,
        password: state.password,
        companyName: state.companyName,
        companyEmail: state.contactEmail || state.email,
        firstName: state.firstName,
        lastName: state.lastName,
      });
      if (reg.access) accessToken = reg.access;
      companyId = reg.company.id;
      if (!accessToken && reg.email_verification_required) {
        const err = new Error('email_not_verified') as Error & { code: string };
        err.code = 'email_not_verified';
        throw err;
      }
    } catch (err) {
      const e = err as Error & { status?: number; code?: string };
      if (e.status === 400 || e.message.includes('already')) {
        const login = await serverLogin(state.email, state.password);
        accessToken = login.access;
        companyId = login.company?.id;
      } else if (e.code === 'email_not_verified') {
        throw e;
      } else {
        throw err;
      }
    }
  }

  if (!accessToken || !companyId) {
    const login = await serverLogin(state.email, state.password);
    accessToken = login.access;
    companyId = login.company?.id || companyId;
  }
  if (!accessToken || !companyId) throw new Error('Could not authenticate owner');

  const patch: Record<string, unknown> = {
    name: state.companyName,
    description: state.description || state.whatYouSell,
    email: state.contactEmail || state.email,
    phone: state.contactPhone,
    brand_color: state.brandColor || '#2563EB',
    address_street: state.addressLine,
    address_country: 'ZA',
  };
  if (state.addressLine?.includes(',')) {
    const [, city] = state.addressLine.split(',').map((s) => s.trim());
    if (city) patch.address_city = city;
  }

  if (state.logoDataUrl) {
    const parsed = dataUrlToBuffer(state.logoDataUrl);
    if (parsed) {
      const media = await serverUploadMedia(
        accessToken,
        companyId,
        parsed.bytes,
        parsed.name,
        parsed.mime
      );
      patch.logo_id = media.id;
    }
  }

  await serverPatchCompany(accessToken, companyId, patch);
  const company = await serverGetCompany(accessToken, companyId);

  const category = await serverCreateCategory(accessToken, companyId, 'Shop');
  const productRefs: { id: string; slug: string }[] = [];
  const products = state.products.filter((p) => p.confirmed || p.name);
  for (const draft of products) {
    let imageUrl = 'https://placehold.co/800x800/png?text=Product';
    if (draft.imageDataUrl?.startsWith('data:image')) {
      const parsed = dataUrlToBuffer(draft.imageDataUrl);
      if (parsed) {
        const media = await serverUploadMedia(
          accessToken,
          companyId,
          parsed.bytes,
          parsed.name,
          parsed.mime
        );
        imageUrl = media.file_url;
      }
    }
    const created = await serverCreateProduct(accessToken, companyId, {
      name: draft.name,
      description: draft.description,
      price: draft.price,
      image: imageUrl,
      category: category.id,
    });
    productRefs.push({ id: created.id, slug: created.slug });
  }

  return { accessToken, companyId, company, categoryId: category.id, productRefs };
}

export async function commitSiteConfigToRepo(params: {
  state: OnboardingState;
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  categoryId: string;
  productRefs: { id: string; slug: string }[];
}): Promise<{ configVersion: number; commitSha: string; steps: PublishStep[] }> {
  const steps: PublishStep[] = [
    { id: 'backend', label: 'Backend setup', state: 'done' },
    { id: 'commit', label: 'Commit site config', state: 'pending' },
    { id: 'merge', label: 'Merge to main', state: 'pending' },
    { id: 'deploy', label: 'Vercel deploy', state: 'pending' },
  ];

  const deployId = `deploy-${Date.now()}`;
  const config = buildSiteConfig({
    company: params.company,
    layout: params.state.layout || 'modern',
    brandColor: params.state.brandColor || params.company.brand_color || '#2563EB',
    secondaryColor: params.state.secondaryColor,
    tagline: params.state.tagline,
    about: params.state.aboutContent || params.state.description,
    social: params.state.social,
    productRefs: params.productRefs,
    categoryId: params.categoryId,
    deployId,
  });

  parseSiteConfig(config);
  const configJson = JSON.stringify(config, null, 2) + '\n';
  const aboutMd = `# About ${config.name}\n\n${config.about || config.description}\n`;

  steps.find((s) => s.id === 'commit')!.state = 'running';
  let commitSha: string;
  if (!isGithubRepoConfigured()) {
    const mock = await mockPublishFiles();
    commitSha = mock.commitSha;
    steps.find((s) => s.id === 'commit')!.state = 'done';
    steps.find((s) => s.id === 'merge')!.state = 'done';
    steps.find((s) => s.id === 'deploy')!.state = 'done';
  } else {
    const published = await publishFilesToMainRepo({
      message: `chore: publish site for ${config.name}`,
      files: [
        { path: 'site-config.json', content: configJson },
        { path: 'content/about.md', content: aboutMd },
      ],
    });
    commitSha = published.commitSha;
    steps.find((s) => s.id === 'commit')!.state = 'done';
    steps.find((s) => s.id === 'merge')!.state = 'done';
    steps.find((s) => s.id === 'deploy')!.state = 'running';
    steps.find((s) => s.id === 'deploy')!.state = 'done';
  }

  return { configVersion: config.version, commitSha, steps };
}