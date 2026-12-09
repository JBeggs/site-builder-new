const STORAGE_KEY = 'sitebuilder_onboarding_image_attachments_v1';
const MAX_ENTRIES = 48;

export type OnboardingImageAttachmentKind = 'logo' | 'banner' | 'product';

type AttachmentRow = {
  dataUrl: string;
  kind?: OnboardingImageAttachmentKind;
  createdAt: number;
};

export function isDataImageUrl(text: string): boolean {
  return text.trim().startsWith('data:image/');
}

function loadMap(): Record<string, AttachmentRow> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, AttachmentRow>;
  } catch {
    return {};
  }
}

function saveMap(map: Record<string, AttachmentRow>): void {
  if (typeof window === 'undefined') return;
  const keys = Object.keys(map).sort((a, b) => map[b].createdAt - map[a].createdAt);
  const pruned: Record<string, AttachmentRow> = {};
  for (const key of keys.slice(0, MAX_ENTRIES)) {
    pruned[key] = map[key];
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // ignore quota
  }
}

export function stashOnboardingImageAttachment(
  dataUrl: string,
  kind?: OnboardingImageAttachmentKind
): string {
  const id = `obimg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const map = loadMap();
  map[id] = { dataUrl, kind, createdAt: Date.now() };
  saveMap(map);
  return id;
}

export function readOnboardingImageAttachment(id: string): string | undefined {
  return loadMap()[id]?.dataUrl;
}

export function latestOnboardingImageAttachment(
  kind: OnboardingImageAttachmentKind
): string | undefined {
  const map = loadMap();
  let best: AttachmentRow | undefined;
  for (const row of Object.values(map)) {
    if (row.kind !== kind) continue;
    if (!best || row.createdAt > best.createdAt) best = row;
  }
  return best?.dataUrl;
}

export function clearOnboardingImageAttachments(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}