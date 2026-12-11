import type { OnboardingState, PageHeroContent, PageContentKey } from './types';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';

export const PAGE_CONTENT_SKIP = 'Skip';
export const PAGE_CONTENT_WRITE = 'Write it for me';

export const PAGE_CONTENT_ORDER: PageContentKey[] = ['about', 'contact', 'shop'];

export function nextPageContentKey(state: OnboardingState): PageContentKey | null {
  const pages = state.pageContent || {};
  const skipped = state.pageContentSkipped || {};
  for (const key of PAGE_CONTENT_ORDER) {
    const hero = pages[key];
    if (hero?.heading && hero.intro) continue;
    if (skipped[key]) continue;
    return key;
  }
  return null;
}

export function isPageContentComplete(state: OnboardingState): boolean {
  return nextPageContentKey(state) === null;
}

export function pageContentPrompt(key: PageContentKey, lang: ScriptedChatLang): string {
  const labels: Record<PageContentKey, string> = {
    about: 'About page',
    contact: 'Contact page',
    shop: 'Products / shop page',
  };
  const write = localizeOnboardingOption(PAGE_CONTENT_WRITE, lang);
  const skip = localizeOnboardingOption(PAGE_CONTENT_SKIP, lang);
  const pageLabels: Record<ScriptedChatLang, Record<PageContentKey, string>> = {
    en: labels,
    af: { about: 'Oor-ons-bladsy', contact: 'Kontakblad', shop: 'Produkte / winkelbladsy' },
    zu: { about: 'Ikhasi mayelana', contact: 'Ikhasi lokuxhumana', shop: 'Imikhiqizo / isitolo' },
    xh: {
      about: 'Iphepha leNkcazo',
      contact: 'Iphepha loNxulumano',
      shop: 'Iphepha leMikhiqizo / evenkile',
    },
  };
  const body: Record<ScriptedChatLang, string> = {
    en: `Set the **{page}** title, hero heading, and intro. Type your own, tap **{write}** (free — we draft from what you told us, no AI edit), or **{skip}**.`,
    af: `Stel die **{page}** titel, helde-opskrif en inleiding. Tik jou eie, of kies **{write}** (gratis) of **{skip}**.`,
    zu: `Setha **{page}** isihloko, isihloko se-hero nolayini. Thayipha okwakho, noma khetha **{write}** (mahhala) noma **{skip}**.`,
    xh: `Misela **{page}** isihloko, isihloko se-hero nentshayelelo. Chwetheza eyakho, cofa **{write}** (simahla) okanye **{skip}**.`,
  };
  return body[lang]
    .replace('{page}', pageLabels[lang][key])
    .replace('{write}', write)
    .replace('{skip}', skip);
}

function businessName(state: OnboardingState): string {
  return state.companyName?.trim() || 'Our business';
}

/** Rule-based copy — does not call AI or consume edits. */
export function pageContentWriteBriefPrompt(
  key: PageContentKey,
  lang: ScriptedChatLang
): string {
  const labels: Record<PageContentKey, string> = {
    about: 'About page',
    contact: 'Contact page',
    shop: 'Products / shop page',
  };
  const body: Record<ScriptedChatLang, string> = {
    en: `Optional: anything specific for your **{page}** copy? (tone, services to highlight, areas you serve — or tap Skip to draft from your answers so far.)`,
    af: `Opsioneel: enigiets spesifiek vir jou **{page}**-teks? (of kies Slaan oor om van jou antwoorde te gebruik.)`,
    zu: `Okukhethwayo: okuthile okukhethekile kwe-**{page}**? (noma thepha Yeqa ukuze sidale ngokusuka ezimpendulweni zakho.)`,
    xh: `Ukhetho: into ethile ye-**{page}**? (okanye cofa Yeka ukuba sidale ngokusuka kwiimpendulo zakho.)`,
  };
  return body[lang].replace('{page}', labels[key]);
}

export function draftPageHero(
  state: OnboardingState,
  key: PageContentKey,
  extraNotes?: string
): PageHeroContent {
  const name = businessName(state);
  const tone = state.toneOfVoice?.trim();
  const usp = state.uniqueSellingPoints?.trim();
  const customers = state.targetCustomers?.trim();
  const cta = state.primaryCta?.trim() || 'Get in touch';
  const area = state.serviceArea?.trim() || state.addressLine?.trim();
  const sell = state.whatYouSell?.trim() || state.description?.trim();

  const notes = extraNotes?.trim();
  if (key === 'about') {
    const introParts = [
      notes && notes.endsWith('.') ? notes : notes ? `${notes}.` : '',
      sell && `${name} focuses on ${sell.toLowerCase().replace(/\.$/, '')}.`,
      customers && `We work with ${customers}.`,
      usp && usp.endsWith('.') ? usp : usp ? `${usp}.` : '',
      area && `Based in ${area}, we are easy to reach when you need us.`,
      tone && `Our voice on this site is ${tone.toLowerCase()}.`,
    ].filter(Boolean);
    return {
      title: `About`,
      heading: `About ${name}`,
      intro: introParts.join(' ') || `${name} is building an online home for customers in South Africa.`,
    };
  }

  if (key === 'contact') {
    const intro = [
      `Questions, quotes, or orders — reach ${name} directly.`,
      state.openingHours && `Hours: ${state.openingHours}.`,
      area && `We serve ${area}.`,
      `Your next step: ${cta}.`,
    ]
      .filter(Boolean)
      .join(' ');
    return {
      title: 'Contact',
      heading: `Contact ${name}`,
      intro,
    };
  }

  const intro = [
    sell && `Browse ${sell.toLowerCase()} from ${name}.`,
    usp && `${usp}.`,
    cta && `Ready to ${cta.toLowerCase()}?`,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    title: state.siteMode === 'news' ? 'Sections' : 'Shop',
    heading: state.siteMode === 'news' ? `Explore ${name}` : `Products from ${name}`,
    intro: intro || `Discover what ${name} offers — quality and service you can trust.`,
  };
}

export function applyPageHeroDraft(
  state: OnboardingState,
  key: PageContentKey,
  extraNotes?: string
): OnboardingState {
  const draft = draftPageHero(state, key, extraNotes);
  const writeNotes = extraNotes?.trim()
    ? { ...state.pageContentWriteNotes, [key]: extraNotes.trim() }
    : state.pageContentWriteNotes;
  return {
    ...state,
    pageContentWriteNotes: writeNotes,
    pageContent: {
      ...state.pageContent,
      [key]: draft,
    },
  };
}

export function parsePageContentTriple(text: string): PageHeroContent | null {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const title = lines[0].replace(/^title:\s*/i, '');
  const heading = lines[1].replace(/^heading:\s*/i, '');
  const intro = lines.slice(2).join('\n').replace(/^intro:\s*/i, '');
  if (!heading) return null;
  return { title: title || undefined, heading, intro: intro || heading };
}