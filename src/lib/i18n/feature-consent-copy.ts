import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import type { ScriptedChatLang } from './scripted-chat-lang';

type Copy = { title: string; body: string; planNote: string };

const EN: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp & email enquiries',
    body: 'Shoppers add items to a cart and send the order to you by WhatsApp or email at checkout, instead of paying online. Good for Free sites and quotes.',
    planNote: 'Included on Free.',
  },
  builder_subdomain_branding: {
    title: 'Builder branding on your subdomain',
    body: 'Your site lives on a subdomain with a small “Powered by 3Pillars” line in the footer.',
    planNote: 'Free plan default subdomain.',
  },
  ai_assisted_edits: {
    title: 'AI-assisted edits',
    body: 'Use AI in your owner dashboard to update copy, colours, and content within your monthly allowance.',
    planNote: 'Available on every plan (limits vary).',
  },
  online_card_checkout: {
    title: 'Online card checkout',
    body: 'Customers pay by card at checkout. Our team configures Yoco and/or PayFast — you never paste secret keys here.',
    planNote: 'Requires Start plan or higher.',
  },
  custom_domain: {
    title: 'Custom domain',
    body: 'Use your own domain name instead of the default subdomain. We handle DNS with your host after launch.',
    planNote: 'Requires Start plan or higher.',
  },
  newsletter_signup: {
    title: 'Newsletter sign-up',
    body: 'A simple email sign-up form in your storefront footer so visitors can join your mailing list.',
    planNote: 'Requires Grow plan or higher.',
  },
  calcom_bookings: {
    title: 'Cal.com bookings',
    body: 'Show a booking calendar on your contact page (you add your Cal.com link in settings later).',
    planNote: 'Requires Grow plan or higher.',
  },
  courier_guy_shipping: {
    title: 'Courier Guy shipping',
    body: 'Show live Courier Guy shipping quotes during checkout when we enable rates on your account.',
    planNote: 'Requires Grow plan or higher.',
  },
  news_publisher_site: {
    title: 'News publisher site',
    body: 'Publish articles, categories, and search — a full local news experience for readers.',
    planNote: 'News / newspaper plan.',
  },
  storefront_contact_form: {
    title: 'Contact form',
    body: 'A contact form on your storefront so visitors can message you without opening their email app.',
    planNote: 'Included on Free.',
  },
};

const AF: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp- & e-posnavrae',
    body: 'Kopers voeg items by ’n mandjie en stuur die bestelling per WhatsApp of e-pos by checkout, in plaas van aanlyn te betaal. Goed vir Gratis werwe en kwotasies.',
    planNote: 'Ingesluit op Gratis.',
  },
  builder_subdomain_branding: {
    title: 'Bouer-handelsmerk op jou subdomein',
    body: 'Jou werf leef op ’n subdomein met ’n klein “Aangedryf deur 3Pillars”-reël in die voetnoot.',
    planNote: 'Gratis plan se verstek subdomein.',
  },
  ai_assisted_edits: {
    title: 'KI-ondersteunde wysigings',
    body: 'Gebruik KI in jou eienaardashboard om teks, kleure en inhoud binne jou maandelikse toelaag op te dateer.',
    planNote: 'Beskikbaar op elke plan (perke verskil).',
  },
  online_card_checkout: {
    title: 'Aanlyn kaartcheckout',
    body: 'Kliënte betaal met kaart by checkout. Ons span stel Yoco en/of PayFast op — jy plak nooit geheime sleutels hier nie.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  custom_domain: {
    title: 'Pasgemaakte domein',
    body: 'Gebruik jou eie domeinnaam in plaas van die verstek subdomein. Ons hanteer DNS met jou host na lansering.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  newsletter_signup: {
    title: 'Nuusbrief-intekening',
    body: '’n Eenvoudige e-posintekenvorm in jou winkel se voetnoot sodat besoekers kan aansluit.',
    planNote: 'Vereis Groei-plan of hoër.',
  },
  calcom_bookings: {
    title: 'Cal.com-besprekings',
    body: 'Wys ’n besprekingskalender op jou kontakblad (jy voeg jou Cal.com-skakel later in instellings by).',
    planNote: 'Vereis Groei-plan of hoër.',
  },
  courier_guy_shipping: {
    title: 'Courier Guy-versending',
    body: 'Wys lewendige Courier Guy-versendingskwotasies by checkout wanneer ons tariewe op jou rekening aktiveer.',
    planNote: 'Vereis Groei-plan of hoër.',
  },
  news_publisher_site: {
    title: 'Nuus-uitgewerwerf',
    body: 'Publiseer artikels, kategorieë en soektog — ’n volle plaaslike nuuservaring vir lesers.',
    planNote: 'Nuus / koerant-plan.',
  },
  storefront_contact_form: {
    title: 'Kontakvorm',
    body: '’n Kontakvorm op jou winkel sodat besoekers jou kan boodskap sonder hul e-posprogram oop te maak.',
    planNote: 'Ingesluit op Gratis.',
  },
};

const ZU: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyili',
    body: 'Abathengi engeza izinto ekalishini bese bathumela i-oda nge-WhatsApp noma i-imeyili e-checkout, esikhundleni sokukhokha ku-inthanethi. Kuhle kumasayithi Amahhala nezicazo.',
    planNote: 'Kufakiwe ku-Mahhala.',
  },
  builder_subdomain_branding: {
    title: 'Uphawu lwakhiwo kwi-subdomain yakho',
    body: 'Isayithi yakho isendaweni ye-subdomain enomugqa omncane “Inikwe amandla yi-3Pillars” ezansi.',
    planNote: 'I-subdomain evamile yeplani Yamahhala.',
  },
  ai_assisted_edits: {
    title: 'Ukulungiswa kusizwa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yakho ukuze ubuyekeze umbhalo, imibala nokuqukethwe ngaphakathi komkhawulo wanyanga zonke.',
    planNote: 'Kuyatholakala kuwo wonke amaplani (imikhawulo iyahluka).',
  },
  online_card_checkout: {
    title: 'Ukukhokha ngekhadi ku-inthanethi',
    body: 'Amakhasimende akhokha ngekhadi e-checkout. Ithimu lethu ilungiselela i-Yoco no/ noma i-PayFast — awukaze unamathisele izikhiye eziyimfihlo lapha.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekile',
    body: 'Sebenzisa igama lesizinda sakho esikhundleni se-subdomain evamile. Sibheke i-DNS nehost yakho ngemuva kokuphuma.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elilula lokubhalisela i-imeyili ezansi kwesitolo sakho ukuze izivakashi zijoyine uhlu lwakho.',
    planNote: 'Idinga iplani ye-Grow noma ephakeme.',
  },
  calcom_bookings: {
    title: 'Ukubhuka nge-Cal.com',
    body: 'Bonisa ikhalenda lokubhuka ekhasini lakho lokuxhumana (ungeza isixhumanisi se-Cal.com kamuva kuzilungiselelo).',
    planNote: 'Idinga iplani ye-Grow noma ephakeme.',
  },
  courier_guy_shipping: {
    title: 'Ukuthumela nge-Courier Guy',
    body: 'Bonisa izicelo zokuthumela ezibukhoma ze-Courier Guy e-checkout uma sivumela izilinganiso ku-akhawunti yakho.',
    planNote: 'Idinga iplani ye-Grow noma ephakeme.',
  },
  news_publisher_site: {
    title: 'Isayithi somshicileli wezindaba',
    body: 'Shicilela izindaba, izigaba nokusesha — isipiliyoni esiphelele sezindaba zendawo kubafundi.',
    planNote: 'Iplani yezindaba / iphephandaba.',
  },
  storefront_contact_form: {
    title: 'Ifomu lokuxhumana',
    body: 'Ifomu lokuxhumana esitolo sakho ukuze izivakashi zikuthumele umlayezo ngaphandle kwe-app ye-imeyili.',
    planNote: 'Kufakiwe ku-Mahhala.',
  },
};

const XH: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyile',
    body: 'Abathengi bongeza izinto ekalishini kwaye bathumele i-odolo nge-WhatsApp okanye i-imeyile kwi-checkout, endaweni yokuhlawula ku-intanethi. Ilungile kwiisayithi zasimahla nezicelo.',
    planNote: 'Ifakwe kwiplani yasimahla.',
  },
  builder_subdomain_branding: {
    title: 'Uphawu lwakhiwo kwi-subdomain yakho',
    body: 'Isayithi yakho ihlala kwi-subdomain enomgceni omncinci “Inikwe amandla yi-3Pillars” efooter.',
    planNote: 'I-subdomain emiselweyo yeplani yasimahla.',
  },
  ai_assisted_edits: {
    title: 'Uhlengahlengiso oluxhaswa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yomnini ukuhlaziya umbhalo, imibala nokuqukethwe ngaphakathi komda wanyanga.',
    planNote: 'Iyafumaneka kuzo zonke iiplani (imida iyahluka).',
  },
  online_card_checkout: {
    title: 'Uhlawulo lwekhadi ku-intanethi',
    body: 'Abathengi bahlawula ngekhadi e-checkout. Iqela lethu liqwalasela i-Yoco ne/ okanye i-PayFast — awuyi kuncamathisela izitshixo zingafihliwe apha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekileyo',
    body: 'Sebenzisa igama lesizinda lakho endaweni ye-subdomain emiselweyo. Sijongana ne-DNS nomphathi wakho emva kokupapasha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elula lokubhalisela i-imeyile efooter yesitolo ukuze undwendwe lungene kuluhlu lwakho.',
    planNote: 'Ifuna iplani ye-Grow okanye ephezulu.',
  },
  calcom_bookings: {
    title: 'Ukubhukisha nge-Cal.com',
    body: 'Bonisa ikhalenda yokubhukisha kwiphepha lakho lokunxibelelana (wongeza ikhonkco le-Cal.com kamva kuseto).',
    planNote: 'Ifuna iplani ye-Grow okanye ephezulu.',
  },
  courier_guy_shipping: {
    title: 'Ukuthumela nge-Courier Guy',
    body: 'Bonisa izibalo zokuthumela ezibukhoma ze-Courier Guy e-checkout xa sivumela iireyithi kwi-akhawunti yakho.',
    planNote: 'Ifuna iplani ye-Grow okanye ephezulu.',
  },
  news_publisher_site: {
    title: 'Isayithi yompapashi weendaba',
    body: 'Papasha iindaba, iindidi nokukhangela — amava epheleleyo eendaba zendawo kubafundi.',
    planNote: 'Iplani yeendaba / iphephandaba.',
  },
  storefront_contact_form: {
    title: 'Ifomu yokunxibelelana',
    body: 'Ifomu yokunxibelelana kwisitolo ukuze undwendwe luthumele umyalezo ngaphandle kwe-app ye-imeyile.',
    planNote: 'Ifakwe kwiplani yasimahla.',
  },
};

const TABLES: Record<ScriptedChatLang, Record<FeatureConsentId, Copy>> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

const INTRO: Record<ScriptedChatLang, string> = {
  en: 'Before we wrap up, I will ask about each optional feature in plain language. Nothing turns on unless you tap Yes. Skip or No means leave it off.',
  af: 'Voordat ons klaarmaak, vra ek oor elke opsionele kenmerk in eenvoudige taal. Niks skakel aan tensy jy Ja tik nie. Slaan oor of Nee beteken los dit af.',
  zu: 'Ngaphambi kokuba siqede, ngizokubuza ngomsebenzi ongakhethwayo ngamunye ngolimi olulula. Akukho okuvulwayo ngaphandle kokuba uchofoze Yebo. Yeqa noma Cha kusho ukushiya kucishiwe.',
  xh: 'Phambi kokuba sigqibe, ndiza kukubuza ngempawu nganye ekhethwayo ngolwimi olulula. Akukho nto ivulwayo ngaphandle kokuba ucofa Ewe. Yeqa okanye Hayi kuthetha uyishiye icinyiwe.',
};

const TURN_ON: Record<ScriptedChatLang, string> = {
  en: 'Turn this on? (Yes / No / Skip)',
  af: 'Skakel dit aan? (Ja / Nee / Slaan oor)',
  zu: 'Vula lokhu? (Yebo / Cha / Yeqa)',
  xh: 'Vula oku? (Ewe / Hayi / Yeqa)',
};

export function featureConsentIntro(lang: ScriptedChatLang): string {
  return INTRO[lang] ?? INTRO.en;
}

export function featureConsentExplanation(lang: ScriptedChatLang, id: FeatureConsentId): Copy {
  const table = TABLES[lang] ?? TABLES.en;
  return table[id] ?? EN[id];
}

export const FEATURE_CONSENT_YES = 'Yes';
export const FEATURE_CONSENT_NO = 'No';
export const FEATURE_CONSENT_SKIP = 'Skip';

export function featureConsentPromptForState(
  lang: ScriptedChatLang,
  id: FeatureConsentId
): string {
  const copy = featureConsentExplanation(lang, id);
  const turnOn = TURN_ON[lang] ?? TURN_ON.en;
  return `${copy.title}\n\n${copy.body}\n\n${copy.planNote}\n\n${turnOn}`;
}