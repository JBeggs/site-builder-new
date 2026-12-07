import { mockApiEnabled } from './mock-backend';

export class AiImageModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiImageModelError';
  }
}

function placeholderSvgDataUrl(label: string, w: number, h: number, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="${color}"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="24">${label}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

export async function generateOnboardingBrandImages(params: {
  kind: 'logo' | 'banner';
  businessName: string;
  whatYouSell: string;
  brandColor?: string;
  count?: number;
}): Promise<string[]> {
  const count = params.count ?? 3;
  const color = params.brandColor || '#4F46E5';

  if (mockApiEnabled() || !process.env.AI_API_KEY) {
    const w = params.kind === 'logo' ? 512 : 1200;
    const h = params.kind === 'logo' ? 512 : 400;
    return Array.from({ length: count }, (_, i) =>
      placeholderSvgDataUrl(`${params.businessName} ${i + 1}`, w, h, color)
    );
  }

  const model = process.env.AI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
  const prompt =
    params.kind === 'logo'
      ? `Simple flat logo icon for "${params.businessName}", a business that sells ${params.whatYouSell}. Brand colour ${color}. White or transparent-friendly background, no text watermark.`
      : `Wide hero banner for "${params.businessName}" (${params.whatYouSell}). Brand colour ${color}, clean modern small-business website header, no embedded text logo.`;

  try {
    const res = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt,
        n: count,
        size: params.kind === 'logo' ? '512x512' : '1536x512',
        response_format: 'b64_json',
      }),
    });

    if (!res.ok) {
      throw new AiImageModelError(await res.text());
    }

    const data = (await res.json()) as {
      data?: { b64_json?: string; url?: string }[];
    };
    const items = data.data || [];
    if (!items.length) throw new AiImageModelError('No images returned');

    return items.map((item) => {
      if (item.b64_json) return `data:image/png;base64,${item.b64_json}`;
      if (item.url) return item.url;
      return placeholderSvgDataUrl(params.businessName, 512, 512, color);
    });
  } catch (err) {
    if (err instanceof AiImageModelError) throw err;
    throw new AiImageModelError(err instanceof Error ? err.message : 'Image model failed');
  }
}