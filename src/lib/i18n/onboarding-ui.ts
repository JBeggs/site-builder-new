import type { OnboardingLanguageCode } from './onboarding-languages';

type UiKey =
  | 'startOver'
  | 'startOverConfirm'
  | 'startOverHint'
  | 'resetMySite'
  | 'resetExplain'
  | 'resetConfirmDialog'
  | 'resetPendingMessage'
  | 'resetRemoveProducts'
  | 'shiftEnterNewLine'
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
  | 'moreLanguagesNeedAi'
  | 'accountEmailPrompt'
  | 'accountPasswordPrompt'
  | 'passwordFieldPlaceholder'
  | 'savePassword'
  | 'passwordSaved'
  | 'micUnavailableTooltip'
  | 'micRecordNoTranscribe'
  | 'ownerEmailTypePrompt'
  | 'ownerEmailExampleTap'
  | 'ownerEmailInvalid'
  | 'companyNameTypePrompt'
  | 'businessTypeTypePrompt'
  | 'brandColorTypePrompt'
  | 'logoDescribePrompt'
  | 'typeYourAnswer'
  | 'quickOptionsHint'
  | 'addressIntroPrompt'
  | 'addressStreetPrompt'
  | 'addressSuburbPrompt'
  | 'addressCityPrompt'
  | 'addressPostalPrompt'
  | 'contactIntroPrompt'
  | 'contactTypeDetailsPrompt'
  | 'useGmailIntentLabel'
  | 'typeCompanyNameIntentLabel'
  | 'contactEmailPrompt'
  | 'contactPhonePrompt'
  | 'contactSkipOption'
  | 'useOwnerEmailContact'
  | 'socialFacebookIntent'
  | 'socialInstagramIntent'
  | 'socialSkipOption'
  | 'socialUrlPrompt'
  | 'productsIntroPrompt'
  | 'productsIntroServicesPrompt'
  | 'productsNamePrompt'
  | 'productsNameServicesPrompt'
  | 'productsPricePrompt'
  | 'productsDescriptionPrompt'
  | 'productsDescriptionConfirmPrompt'
  | 'productsPhotoPrompt'
  | 'productsStockPrompt'
  | 'productsAfterItemPrompt'
  | 'productsAddLater'
  | 'productsAddAnother'
  | 'productsUseDraftDescription';

const en: Record<UiKey, string> = {
  startOver: 'Start over',
  startOverConfirm: 'Start over? This clears your answers so far.',
  startOverHint: 'Clears setup chat only — not your launched site.',
  resetMySite: 'Reset my site',
  resetExplain:
    'Once-off R{fee} fee. Rebuilds your site design and setup chat from scratch. Your account, company, plan, and domain stay as they are.',
  resetConfirmDialog:
    'Reset your site for R{fee} once-off? We will rebuild setup from scratch. Your account, company, plan, and domain are kept.',
  resetPendingMessage: "Reset requested — we'll confirm payment and reset your site.",
  resetRemoveProducts: 'Also remove my products',
  shiftEnterNewLine: 'Shift+Enter for a new line',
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
  quickOptionsHint: 'Tap an option or type below',
  ownerEmailTypePrompt: 'Great — type the email address you want for your owner account.',
  ownerEmailExampleTap:
    'That button is just an example. Type the real email address you want to use.',
  ownerEmailInvalid: 'That does not look like an email address. Example: you@gmail.com',
  companyNameTypePrompt: 'What is your company or shop name? Type it below.',
  businessTypeTypePrompt: 'Tell me what you sell or offer in your own words.',
  brandColorTypePrompt: 'Type a brand colour as hex, e.g. #4F46E5',
  logoDescribePrompt: 'Describe your logo briefly, or skip for now.',
  typeYourAnswer: 'Type your answer below.',
  addressIntroPrompt:
    'Where are you based? Type your street, suburb, city, and postal code in one message — or tap Online only if you have no street address.',
  addressStreetPrompt: 'What is your street address?',
  addressSuburbPrompt: 'Which suburb? (Tap Skip if not needed)',
  addressCityPrompt: 'Which city or town?',
  addressPostalPrompt: 'What is the postal code? (Tap Skip if not needed)',
  contactIntroPrompt:
    'What contact email and phone should customers see? Type them below (one or both).',
  contactTypeDetailsPrompt: 'Type the contact email and/or phone number customers should see.',
  contactEmailPrompt: 'What contact email should customers see?',
  contactPhonePrompt: 'What phone number should customers see?',
  contactSkipOption: 'Skip',
  useOwnerEmailContact: 'Use owner email',
  useGmailIntentLabel: 'Use a Gmail I check daily',
  typeCompanyNameIntentLabel: 'Type my company name',
  socialSkipOption: 'Skip for now',
  socialFacebookIntent: 'Add Facebook link',
  socialInstagramIntent: 'Add Instagram link',
  socialUrlPrompt: 'Paste the full link (starting with https://).',
  productsIntroPrompt:
    "Add what you sell to your shop. Type a product name below, or tap I'll add products later.",
  productsIntroServicesPrompt:
    "Add a service or booking to your site. Type the service name below, or tap I'll add products later.",
  productsNamePrompt: 'What is this product called?',
  productsNameServicesPrompt: 'What is this service or package called?',
  productsPricePrompt: 'What is the price in ZAR (numbers only, e.g. 199 or 199.50)?',
  productsDescriptionPrompt: 'Describe it in your own words (a few sentences).',
  productsDescriptionConfirmPrompt:
    'Here is a draft description based only on what you typed. Edit in chat or tap Use this description.',
  productsPhotoPrompt:
    'Optional: paste a product photo message if your chat supports image upload, or tap Skip.',
  productsStockPrompt:
    'Optional: note stock quantity or variants (e.g. Size S/M/L), or tap Skip.',
  productsAfterItemPrompt: 'Product saved. Add another product or finish setup.',
  productsAddLater: "I'll add products later",
  productsAddAnother: 'Add another product',
  productsUseDraftDescription: 'Use this description',
  moreLanguagesNeedAi:
    'More languages work fully when AI_API_KEY is set (e.g. free Google Gemini). Continuing in English for now.',
  accountEmailPrompt: 'What email should we use for your owner account?',
  accountPasswordPrompt: 'Choose a password below — it never appears in the chat history.',
  passwordFieldPlaceholder: 'Create a strong password',
  savePassword: 'Save password',
  passwordSaved: 'Password saved securely',
  micUnavailableTooltip:
    'Voice typing needs Chrome or Edge. You can still type your answer.',
  micRecordNoTranscribe:
    'Recorded audio, but this browser cannot transcribe speech. Please type your answer.',
};

const af: Partial<Record<UiKey, string>> = {
  startOver: 'Begin voor',
  startOverConfirm: 'Begin voor? Dit vee jou antwoorde tot dusver uit.',
  startOverHint: 'Vee net die opstel-klets uit — nie \'n gepubliseerde werf nie.',
  resetMySite: 'Herstel my werf',
  resetExplain:
    'R{fee} eensmalig. Bou jou werf-ontwerp en opstel-klets van voor af. Rekening, maatskappy, plan en domein bly.',
  resetConfirmDialog:
    'Herstel jou werf vir R{fee} eensmalig? Ons begin die opstel van voor af. Rekening, maatskappy, plan en domein bly.',
  resetPendingMessage: 'Herstel aangevra — ons bevestig betaling en herstel jou werf.',
  resetRemoveProducts: 'Verwyder ook my produkte',
  shiftEnterNewLine: 'Shift+Enter vir \'n nuwe reël',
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
  accountEmailPrompt: 'Watter e-pos vir jou eienaarsrekening?',
  accountPasswordPrompt: 'Kies \'n wagwoord hieronder — dit verskyn nie in die kletsgeskiedenis nie.',
  passwordFieldPlaceholder: 'Skep \'n sterk wagwoord',
  savePassword: 'Stoor wagwoord',
  passwordSaved: 'Wagwoord veilig gestoor',
};

const zu: Partial<Record<UiKey, string>> = {
  startOver: 'Qala phansi',
  startOverConfirm: 'Qala phansi? Lokhu kususa izimpendulo zakho ezivele zikhona.',
  startOverHint: 'Kususa ingxoxo yokusetha kuphela — hhayi isayithi esishicilelwe.',
  resetMySite: 'Setha kabusha isayithi yami',
  resetExplain:
    'Imali eyodwa engu-R{fee}. Sakha kabusha ukuklama nokusetha kwengxoxo. I-akhawunti, inkampani, iphlan nomkhondo kuyahlala.',
  resetConfirmDialog:
    'Setha kabusha isayithi ngama-R{fee} eyodwa? Siqala ukusetha kabusha. I-akhawunti, inkampani, iphlan nomkhondo kuyahlala.',
  resetPendingMessage: 'Ukusetha kabusha kuceliwe — sizoqinisekisa inkokhelo nokusetha kabusha.',
  resetRemoveProducts: 'Susa nemikhiqizo yami',
  shiftEnterNewLine: 'Shift+Enter umugqa omusha',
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
  accountEmailPrompt: 'Iliphi i-imeyili yomninimboni?',
  accountPasswordPrompt: 'Khetha iphasiwedi ngezansi — ayibonakali kumlolongo wencoko.',
  passwordFieldPlaceholder: 'Dala iphasiwedi eqinile',
  savePassword: 'Londoloza iphasiwedi',
  passwordSaved: 'Iphasiwedi ilondoloziwe',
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