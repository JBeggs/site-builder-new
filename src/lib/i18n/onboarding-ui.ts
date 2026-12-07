import type { OnboardingLanguageCode } from './onboarding-languages';

type UiKey =
  | 'startOver'
  | 'reviewTitle'
  | 'reviewSubtitle'
  | 'ownerEmail'
  | 'ownerPassword'
  | 'companyName'
  | 'contactEmail'
  | 'whatYouSell'
  | 'address'
  | 'brandColor'
  | 'layout'
  | 'launch'
  | 'backToChat'
  | 'jumpReview'
  | 'collectedDetails'
  | 'assistantTitle'
  | 'assistantSubtitle'
  | 'inputPlaceholder'
  | 'moreLanguagesNeedAi';

const en: Record<UiKey, string> = {
  startOver: 'Start over',
  reviewTitle: 'Final review',
  reviewSubtitle: 'Edit anything before we publish. Saved data is stored in English for your live site.',
  ownerEmail: 'Owner account email',
  ownerPassword: 'Owner password',
  companyName: 'Company name',
  contactEmail: 'Contact email',
  whatYouSell: 'What you sell',
  address: 'Address',
  brandColor: 'Brand colour',
  layout: 'Layout',
  launch: 'Launch my site',
  backToChat: 'Back to chat',
  jumpReview: 'Jump to review',
  collectedDetails: 'Collected details',
  assistantTitle: 'Site setup assistant',
  assistantSubtitle: 'Answer one question at a time — I will reply in your chosen language.',
  inputPlaceholder: 'Type your answer…',
  moreLanguagesNeedAi:
    'More languages work fully when AI_API_KEY is set (e.g. free Google Gemini). Continuing in English for now.',
};

const af: Partial<Record<UiKey, string>> = {
  startOver: 'Begin voor',
  reviewTitle: 'Laaste hersiening',
  reviewSubtitle: 'Wysig enige iets voor ons publiseer. Data word in Engels vir jou werf gestoor.',
  ownerEmail: 'Eienaars e-pos',
  ownerPassword: 'Eienaars wagwoord',
  companyName: 'Maatskappy naam',
  contactEmail: 'Kontak e-pos',
  whatYouSell: 'Wat jy verkoop',
  address: 'Adres',
  brandColor: 'Handelsmerk kleur',
  layout: 'Uitleg',
  launch: 'Begin my werf',
  backToChat: 'Terug na klets',
  jumpReview: 'Gaan na hersiening',
  collectedDetails: 'Versamelde besonderhede',
  assistantTitle: 'Werf-opstel assistent',
  assistantSubtitle: 'Beantwoord een vraag op \'n slag — ek antwoord in Afrikaans.',
  inputPlaceholder: 'Tik jou antwoord…',
};

const zu: Partial<Record<UiKey, string>> = {
  startOver: 'Qala phansi',
  reviewTitle: 'Ukubuyekeza kokugcina',
  reviewSubtitle: 'Hlela ngaphambi kokushicilela. Idatha igcinwa ngesiNgisi kwisayithi.',
  ownerEmail: 'I-imeyili yomninimboni',
  ownerPassword: 'Iphasiwedi yomninimboni',
  companyName: 'Igama lenkampani',
  contactEmail: 'I-imeyili yokuxhumana',
  whatYouSell: 'Okuthengisayo',
  address: 'Ikheli',
  brandColor: 'Umbala womkhiqizo',
  layout: 'Ukuhlelwa',
  launch: 'Qalisa isayithi yami',
  backToChat: 'Buyela ekuxoxeni',
  jumpReview: 'Yiya ekubuyekezeni',
  collectedDetails: 'Imininingwane eqoqiwe',
  assistantTitle: 'Umsizi wokwakha isayithi',
  assistantSubtitle: 'Phendula umbuzo owodwa — ngizophendula ngesiZulu.',
  inputPlaceholder: 'Thayipha impendulo…',
};

const tables: Partial<Record<OnboardingLanguageCode, Partial<Record<UiKey, string>>>> = {
  en: en,
  af,
  zu,
};

export function uiString(lang: string | undefined, key: UiKey): string {
  const code = (lang || 'en') as OnboardingLanguageCode;
  if (code === 'en') return en[key];
  return tables[code]?.[key] || en[key];
}