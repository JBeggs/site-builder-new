import type { AiPlanId } from '@/config/ai-allowances';
import type { PlanFeatureSet } from '@/config/plan-features';
import { AI_PLANS } from '@/config/ai-allowances';
import type { ScriptedChatLang } from './scripted-chat-lang';

function priceLabel(zar: number, lang: ScriptedChatLang): string {
  if (zar === 0) {
    const r0: Record<ScriptedChatLang, string> = {
      en: 'R0',
      af: 'R0',
      zu: 'R0',
      xh: 'R0',
    };
    return r0[lang];
  }
  const formatted = `R${zar.toLocaleString('en-US')}`;
  const perMo: Record<ScriptedChatLang, string> = {
    en: `${formatted}/mo`,
    af: `${formatted}/maand`,
    zu: `${formatted}/inyanga`,
    xh: `${formatted}/inyanga`,
  };
  return perMo[lang];
}

export function pricingPlansLead(lang: ScriptedChatLang): string {
  const leads: Record<ScriptedChatLang, string> = {
    en: 'Free to build and launch — compare plans anytime. No pressure to upgrade.',
    af: 'Gratis om te bou en te lansering — vergelyk planne enige tyd. Geen druk om op te gradeer nie.',
    zu: 'Mahhala ukwakha nokuphuma bukhoma — qhathanisa izinhlelo noma nini. Awudingi ukuthuthukisa manje.',
    xh: 'Simahla ukwakha nokupapasha — thelekisa iiplani nanini na. Akukho ngxiniseko yokuthuthukisa.',
  };
  return leads[lang];
}

export function pricingPlanTitle(
  lang: ScriptedChatLang,
  id: AiPlanId,
  priceZarMonthly: number,
  label: string
): string {
  const price = priceLabel(priceZarMonthly, lang);
  const newsLabel: Record<ScriptedChatLang, string> = {
    en: 'News / newspaper',
    af: 'Nuus / koerant',
    zu: 'Izindaba / iphephandaba',
    xh: 'Iindaba / iphephandaba',
  };
  const displayLabel = id === 'news' ? newsLabel[lang] : label;
  return `${displayLabel}, ${price}`;
}

export function pricingPlanCardLines(
  lang: ScriptedChatLang,
  id: AiPlanId,
  f: PlanFeatureSet,
  monthlyEdits: number
): string[] {
  const builders: Record<AiPlanId, Record<ScriptedChatLang, string[]>> = {
    free: {
      en: [
        `${f.maxSites} site`,
        `Up to ${f.maxProducts} products`,
        'Your subdomain with builder branding',
        'Enquiries via WhatsApp or email (no card checkout)',
        `${monthlyEdits} AI-assisted edits/month`,
      ],
      af: [
        `${f.maxSites} werf`,
        `Tot ${f.maxProducts} produkte`,
        'Jou subdomein met bouer-handelsmerk',
        'Navrae via WhatsApp of e-pos (geen kaart-checkout nie)',
        `${monthlyEdits} KI-redigeringe/maand`,
      ],
      zu: [
        `Isayithi engu-${f.maxSites}`,
        `Kuze kube ${f.maxProducts} imikhiqizo`,
        'Isizinda sakho esine-branding yomakhi',
        'Imibuzo nge-WhatsApp noma i-imeyili (akukho ukukhokha ngekhadi)',
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
      ],
      xh: [
        `Isayithi eyi-${f.maxSites}`,
        `Ukufikelela kwimikhiqizo engu-${f.maxProducts}`,
        'Isizinda sakho kunye nobranding womakhi',
        'Imibuzo nge-WhatsApp okanye i-imeyile (akukho rhokhi yekhadi)',
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
      ],
    },
    start: {
      en: [
        'Custom domain included',
        'Yoco + PayFast card checkout',
        `${f.maxProducts} products`,
        `${monthlyEdits} AI-assisted edits/month`,
      ],
      af: [
        'Pasgemaakte domein ingesluit',
        'Yoco + PayFast kaart-checkout',
        `${f.maxProducts} produkte`,
        `${monthlyEdits} KI-redigeringe/maand`,
      ],
      zu: [
        'Isizinda sakho sokufaneleka',
        'Yoco + PayFast ukukhokha ngekhadi',
        `${f.maxProducts} imikhiqizo`,
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
      ],
      xh: [
        'Isizinda sakho sikhethekileyo sifakiwe',
        'Yoco + PayFast urhokho lwekhadi',
        `${f.maxProducts} imikhiqizo`,
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
      ],
    },
    grow: {
      en: [
        'Courier Guy shipping rates',
        'Newsletter sign-up',
        'Cal.com bookings',
        `${f.maxProducts} products`,
        `${monthlyEdits} AI-assisted edits/month`,
      ],
      af: [
        'Courier Guy-versendingspryse',
        'Nuusbrief-intekening',
        'Cal.com besprekings',
        `${f.maxProducts} produkte`,
        `${monthlyEdits} KI-redigeringe/maand`,
      ],
      zu: [
        'Amazinga we-Courier Guy',
        'Ukubhalisela incwadi yezindaba',
        'Ukubhuka nge-Cal.com',
        `${f.maxProducts} imikhiqizo`,
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
      ],
      xh: [
        'Amaxabiso okuthumela e-Courier Guy',
        'Ukubhalisela incwadi yezindaba',
        'Ukubhukisha nge-Cal.com',
        `${f.maxProducts} imikhiqizo`,
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
      ],
    },
    business: {
      en: [
        `${monthlyEdits} AI-assisted edits/month`,
        'Everything in Grow',
        `Up to ${f.maxProducts} products`,
        `${f.maxSites} sites on one account`,
      ],
      af: [
        `${monthlyEdits} KI-redigeringe/maand`,
        'Alles in Grow',
        `Tot ${f.maxProducts} produkte`,
        `${f.maxSites} werwe op een rekening`,
      ],
      zu: [
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
        'Konke okuvela ku-Grow',
        `Kuze kube ${f.maxProducts} imikhiqizo`,
        `Amasayithi angu-${f.maxSites} kwi-akhawunti eyodwa`,
      ],
      xh: [
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
        'Yonke into eGrow',
        `Ukufikelela kwimikhiqizo engu-${f.maxProducts}`,
        `Iisayithi ezi-${f.maxSites} kwi-akhawunti enye`,
      ],
    },
    news: {
      en: [
        `Full news site (Riverside Herald style)`,
        `${AI_PLANS.news.monthlyEdits.toLocaleString('en-US')} AI edits for writing, images, and social`,
        'Sections, editors, and magazine layout',
        'Our most complete option for publishers',
      ],
      af: [
        'Volledige nuuswerf (soos Riverside Herald)',
        `${AI_PLANS.news.monthlyEdits.toLocaleString('en-US')} KI-redigeringe vir skryf, beelde en sosiaal`,
        'Afdelings, redakteurs en koerant-uitleg',
        'Ons mees volledige opsie vir uitgewers',
      ],
      zu: [
        'Isayithi yezindaba ephelele (isitayela se-Riverside Herald)',
        `${AI_PLANS.news.monthlyEdits.toLocaleString('en-US')} ukulungisa nge-AI kokubhala, izithombe nezokuxhumana`,
        'Izigaba, abahleli kunethayiphi yemagazini',
        'Inketho yethu ephelele kakhulu kubashicileli',
      ],
      xh: [
        'Isayithi yezindaba epheleleyo (umzekelo Riverside Herald)',
        `${AI_PLANS.news.monthlyEdits.toLocaleString('en-US')} ukulungiswa nge-AI kobhaliso, imifanekiso nezentlalo`,
        'Iimmeko, abahleli kunembonakalo yemagazini',
        'Inketho yethu epheleleyo kakhulu kwabapapashayo',
      ],
    },
  };

  return builders[id][lang];
}