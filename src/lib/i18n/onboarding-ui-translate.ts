import type { UiKey } from './onboarding-ui';
import { ONBOARDING_UI_EN } from './onboarding-ui';
import { isScriptedChatLang } from './scripted-chat-lang';
import { aiConfigured, chatCompletion } from '@/lib/server/ai-client';
import { languageLabel } from './onboarding-languages';

const cache = new Map<string, string>();

function cacheKey(lang: string, key: string) {
  return `${lang}:${key}`;
}

function targetLanguageName(lang: string, custom?: string): string {
  if (lang === 'other' && custom?.trim()) return custom.trim();
  return languageLabel(lang);
}

/** AI translation for picker languages without static tables (e.g. other). Logs missing keys. */
export async function translateUiStringAsync(
  lang: string,
  key: UiKey,
  customLocale?: string
): Promise<string> {
  if (lang === 'en') return ONBOARDING_UI_EN[key];
  if (isScriptedChatLang(lang)) {
    throw new Error(`translateUiStringAsync called for scripted lang ${lang}.${key}`);
  }
  const ck = cacheKey(lang, key);
  const hit = cache.get(ck);
  if (hit) return hit;

  const english = ONBOARDING_UI_EN[key];
  if (!aiConfigured()) {
    console.warn(`[onboarding-ui] missing ${lang}.${key} and AI not configured`);
    return english;
  }

  const target = targetLanguageName(lang, customLocale);
  console.warn(`[onboarding-ui] missing static string — AI translate ${lang}.${key} → ${target}`);

  try {
    const { content } = await chatCompletion({
      system: `Translate UI copy to ${target}. Return ONLY the translated text. Keep {fee} and markdown (**bold**) unchanged. Sound natural for South African ${target} speakers.`,
      messages: [{ role: 'user', content: english }],
    });
    const translated = content.trim() || english;
    cache.set(ck, translated);
    return translated;
  } catch (e) {
    console.warn(`[onboarding-ui] AI translate failed for ${lang}.${key}`, e);
    return english;
  }
}

export async function translateUserFacingLines(
  lang: string,
  lines: string[],
  customLocale?: string
): Promise<string[]> {
  if (isScriptedChatLang(lang) || !lines.length) return lines;
  if (!aiConfigured()) return lines;
  const target = targetLanguageName(lang, customLocale);
  const { content } = await chatCompletion({
    system: `Translate each string to ${target}. Return JSON {"lines": string[]} with the same number of items. Keep URLs, prices (R99), and email-format examples unchanged.`,
    messages: [{ role: 'user', content: JSON.stringify(lines) }],
    jsonMode: true,
  });
  try {
    const parsed = JSON.parse(content) as { lines?: string[] };
    if (Array.isArray(parsed.lines) && parsed.lines.length === lines.length) {
      return parsed.lines;
    }
  } catch {
    /* fall through */
  }
  return lines;
}