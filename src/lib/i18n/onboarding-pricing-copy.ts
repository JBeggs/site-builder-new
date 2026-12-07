import { AI_PLANS } from '@/config/ai-allowances';

function newsPriceLabel(): string {
  return `R${AI_PLANS.news.priceZar.toLocaleString('en-US')}`;
}

function newsEditsLabel(): string {
  return AI_PLANS.news.monthlyEdits.toLocaleString('en-US');
}

/** Customer-facing News plan mention (en / af / zu). */
export function newsPlanGentleMention(language?: string): string {
  const price = newsPriceLabel();
  const edits = newsEditsLabel();
  const code = language === 'af' || language === 'zu' ? language : 'en';
  if (code === 'af') {
    return `Nuuspublikasie-plan — ${price}/maand met ${edits} KI-redigeringe vir skryf, beelde en sosiale plasings. Gebou vir klein SA-nuuskamers; gradeer net op as jy die ekstra kapasiteit nodig het.`;
  }
  if (code === 'zu') {
    return `Uhlelo lwezindaba — ${price}/inyanga nge-${edits} ukulungisa nge-AI kokubhala, izithombe nezokuxhumana. Kwenzelwe ama-newsroom amancane e-SA; thuthukisa kuphela uma udinga amandla engeziwe.`;
  }
  return `News publisher plan — ${price}/month with ${edits} AI edits for writing, images, and social posts. Built for small SA newsrooms; upgrade only if you need the extra capacity.`;
}