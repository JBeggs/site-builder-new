import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import type { ScriptedChatLang } from './scripted-chat-lang';

type Copy = { title: string; body: string; planNote: string };

const EN: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp & email enquiries',
    body: 'Shoppers add items to a cart and send the order to you by WhatsApp or email at checkout, instead of paying online. Good for Free sites and quotes.',
    planNote: 'Included on Free.',
  },
  ai_assisted_edits: {
    title: 'AI-assisted edits',
    body: 'Use AI in your owner dashboard to update copy, colours, and content within your monthly allowance.',
    planNote: 'Available on every plan (limits vary).',
  },
  online_card_checkout: {
    title: 'Online card checkout',
    body: 'Customers pay by card at checkout. First set up and verify your own Yoco and/or PayFast merchant account; our team then connects it for you — you never paste secret keys here.',
    planNote: 'Requires Start plan or higher.',
  },
  custom_domain: {
    title: 'Custom domain',
    body: 'Use your own domain name instead of the free your-site.vercel.app address. Our team helps with DNS after launch.',
    planNote: 'Requires Start plan or higher.',
  },
  newsletter_signup: {
    title: 'Newsletter sign-up',
    body: 'A simple email sign-up form in your storefront footer so visitors can join your mailing list.',
    planNote: 'Included on every plan (opt-in at setup).',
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
  storefront_about_page: {
    title: 'About / Our Story page',
    body: 'Adds an About page and an “Our Story” button on your home hero so you can share who you are.',
    planNote: 'Optional — skip if you do not need it.',
  },
  storefront_shipping_page: {
    title: 'Shipping information page',
    body: 'A /shipping page with neutral wording you can edit — only add this if you ship orders to customers.',
    planNote: 'Optional — we do not invent couriers or SLAs.',
  },
  storefront_returns_page: {
    title: 'Returns page',
    body: 'A /returns page for your return policy. Skip if returns do not apply to your business yet.',
    planNote: 'Optional.',
  },
  storefront_faq_page: {
    title: 'FAQ page',
    body: 'A short FAQ page you can expand later. Skip if you prefer contact only.',
    planNote: 'Optional.',
  },
  storefront_privacy_page: {
    title: 'Privacy policy',
    body: 'A starter privacy page using your shop name and contact details — customise before launch if you need to.',
    planNote: 'Optional but common for online shops.',
  },
  storefront_terms_page: {
    title: 'Terms of service',
    body: 'A starter terms page you can edit with your adviser. Skip if you do not need one yet.',
    planNote: 'Optional.',
  },
  storefront_articles_promo: {
    title: 'Articles on your shop',
    body: 'Shows Articles in the menu and a home shelf when you publish blog posts — good for news or updates.',
    planNote: 'Optional — only useful if you write articles.',
  },
  storefront_community_band: {
    title: 'Community sign-up band',
    body: 'A closing band on the home page inviting visitors to create a customer account. Skip if you do not want that prompt.',
    planNote: 'Optional.',
  },
  storefront_cookie_notice: {
    title: 'Cookie notice',
    body: 'A small banner explaining cookies. We also show it automatically if you turn on analytics that use cookies.',
    planNote: 'Optional unless analytics need it.',
  },
};

const AF: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp- & e-posnavrae',
    body: 'Kopers voeg items by ’n mandjie en stuur die bestelling per WhatsApp of e-pos by checkout, in plaas van aanlyn te betaal. Goed vir Gratis werwe en kwotasies.',
    planNote: 'Ingesluit op Gratis.',
  },
  ai_assisted_edits: {
    title: 'KI-ondersteunde wysigings',
    body: 'Gebruik KI in jou eienaardashboard om teks, kleure en inhoud binne jou maandelikse toelaag op te dateer.',
    planNote: 'Beskikbaar op elke plan (perke verskil).',
  },
  online_card_checkout: {
    title: 'Aanlyn kaartcheckout',
    body: 'Kliënte betaal met kaart by checkout. Skep en verifieer eers jou eie Yoco- en/of PayFast-handelaarsrekening; ons span koppel dit dan vir jou — jy plak nooit geheime sleutels hier nie.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  custom_domain: {
    title: 'Pasgemaakte domein',
    body: 'Gebruik jou eie domeinnaam in plaas van die gratis your-site.vercel.app-adres. Ons span help met DNS na lansering.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  newsletter_signup: {
    title: 'Nuusbrief-intekening',
    body: '’n Eenvoudige e-posintekenvorm in jou winkel se voetnoot sodat besoekers kan aansluit.',
    planNote: 'Ingesluit op elke plan (opt-in by opstelling).',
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
  storefront_about_page: {
    title: 'Oor ons / Ons storie-bladsy',
    body: 'Voeg ’n Oor-bladsy en ’n “Ons storie”-knoppie op jou tuisblad by.',
    planNote: 'Opsioneel.',
  },
  storefront_shipping_page: {
    title: 'Versendingsbladsy',
    body: '’n /shipping-bladsy met neutrale teks wat jy kan wysig — net as jy bestellings versend.',
    planNote: 'Opsioneel — ons vind nie koeriers of SLA’s uit nie.',
  },
  storefront_returns_page: {
    title: 'Terugsendingsbladsy',
    body: '’n /returns-bladsy vir jou beleid. Slaan oor as dit nog nie van toepassing is nie.',
    planNote: 'Opsioneel.',
  },
  storefront_faq_page: {
    title: 'GvV-bladsy',
    body: '’n Kort GvV-bladsy wat jy later kan uitbrei.',
    planNote: 'Opsioneel.',
  },
  storefront_privacy_page: {
    title: 'Privaatheidbeleid',
    body: '’n Begin-privaatheidbladsy met jou winkelnaam en kontakbesonderhede.',
    planNote: 'Opsioneel maar algemeen.',
  },
  storefront_terms_page: {
    title: 'Diensbepalings',
    body: '’n Begin-terme-bladsy wat jy met jou adviseur kan wysig.',
    planNote: 'Opsioneel.',
  },
  storefront_articles_promo: {
    title: 'Artikels op jou winkel',
    body: 'Wys Artikels in die kieslys en ’n rak op die tuisblad as jy plasings publiseer.',
    planNote: 'Opsioneel.',
  },
  storefront_community_band: {
    title: 'Gemeenskap-intekenband',
    body: '’n Band onderaan die tuisblad wat besoekers nooi om ’n rekening te skep.',
    planNote: 'Opsioneel.',
  },
  storefront_cookie_notice: {
    title: 'Koekie-kennisgewing',
    body: '’n Klein koekie-banier. Word ook gewys as analitiese koekies aan is.',
    planNote: 'Opsioneel tensy analitiese dit vereis.',
  },
};

const ZU: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyili',
    body: 'Abathengi engeza izinto ekalishini bese bathumela i-oda nge-WhatsApp noma i-imeyili e-checkout, esikhundleni sokukhokha ku-inthanethi. Kuhle kumasayithi Amahhala nezicazo.',
    planNote: 'Kufakiwe ku-Mahhala.',
  },
  ai_assisted_edits: {
    title: 'Ukulungiswa kusizwa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yakho ukuze ubuyekeze umbhalo, imibala nokuqukethwe ngaphakathi komkhawulo wanyanga zonke.',
    planNote: 'Kuyatholakala kuwo wonke amaplani (imikhawulo iyahluka).',
  },
  online_card_checkout: {
    title: 'Ukukhokha ngekhadi ku-inthanethi',
    body: 'Amakhasimende akhokha ngekhadi e-checkout. Qala ngokuqamba nokuqinisekisa i-akhawunti yakho ye-Yoco no/ noma i-PayFast; ithimu lethu liyixhuma — awukaze unamathisele izikhiye eziyimfihlo lapha.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekile',
    body: 'Sebenzisa igama lesizinda sakho esikhundleni sekheli lemahhala le-your-site.vercel.app. Ithimu lethu lisiza ne-DNS ngemuva kokuphuma.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elilula lokubhalisela i-imeyili ezansi kwesitolo sakho ukuze izivakashi zijoyine uhlu lwakho.',
    planNote: 'Kufakiwe kuwo wonke amaplani (ukukhetha ekusethweni).',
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
  storefront_about_page: {
    title: 'Ikhasi le-About / Indaba yethu',
    body: 'Yengeza ikhasi le-About nenkinobho ethi “Indaba yethu” ekhaya.',
    planNote: 'Ukukhetha.',
  },
  storefront_shipping_page: {
    title: 'Ikhasi lokuthumela',
    body: 'Ikhasi le-/shipping elinemibhalo eneutral ongayihlela — uma uthumela ama-oda.',
    planNote: 'Ukukhetha.',
  },
  storefront_returns_page: {
    title: 'Ikhasi lokubuyisa',
    body: 'Ikhasi le-/returns lepolisi yakho yokubuyisa.',
    planNote: 'Ukukhetha.',
  },
  storefront_faq_page: {
    title: 'Ikhasi le-FAQ',
    body: 'Ikhasi elifushane le-FAQ ongalinweba kamuva.',
    planNote: 'Ukukhetha.',
  },
  storefront_privacy_page: {
    title: 'Inqubomgomo yobumfihlo',
    body: 'Ikhasi lokuqala lobumfihlo elisebenzisa igama lesitolo nesithintana.',
    planNote: 'Ukukhetha.',
  },
  storefront_terms_page: {
    title: 'Imigomo yesevisi',
    body: 'Ikhasi lokuqala lemigomo ongayihlela nomeluleki wakho.',
    planNote: 'Ukukhetha.',
  },
  storefront_articles_promo: {
    title: 'Izindaba esitolo',
    body: 'Bonisa izindaba kumenyu nasethelo ekhaya lapho ushicilela.',
    planNote: 'Ukukhetha.',
  },
  storefront_community_band: {
    title: 'Ibhendi yomphakathi',
    body: 'Ibhendi ekugcineni ekhaya ikukhuthaza ukudala i-akhawunti.',
    planNote: 'Ukukhetha.',
  },
  storefront_cookie_notice: {
    title: 'Isaziso samakhukhi',
    body: 'Ibhena elincane samakhukhi; ivezwa futhi uma i-analytics idinga amakhukhi.',
    planNote: 'Ukukhetha.',
  },
};

const XH: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyile',
    body: 'Abathengi bongeza izinto ekalishini kwaye bathumele i-odolo nge-WhatsApp okanye i-imeyile kwi-checkout, endaweni yokuhlawula ku-intanethi. Ilungile kwiisayithi zasimahla nezicelo.',
    planNote: 'Ifakwe kwiplani yasimahla.',
  },
  ai_assisted_edits: {
    title: 'Uhlengahlengiso oluxhaswa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yomnini ukuhlaziya umbhalo, imibala nokuqukethwe ngaphakathi komda wanyanga.',
    planNote: 'Iyafumaneka kuzo zonke iiplani (imida iyahluka).',
  },
  online_card_checkout: {
    title: 'Uhlawulo lwekhadi ku-intanethi',
    body: 'Abathengi bahlawula ngekhadi e-checkout. Qala ngokwenza nokuqinisekisa i-akhawunti yakho ye-Yoco ne/ okanye i-PayFast; iqela lethu liyidibanisa — awuyi kuncamathisela izitshixo zingafihliwe apha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekileyo',
    body: 'Sebenzisa igama lesizinda lakho endaweni yedilesi yasimahla ye-your-site.vercel.app. Iqela lethu liza kunceda nge-DNS emva kokupapasha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elula lokubhalisela i-imeyile efooter yesitolo ukuze undwendwe lungene kuluhlu lwakho.',
    planNote: 'Ifakwe kuzo zonke iiplani (ukhetho ekusetyweni).',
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
  storefront_about_page: {
    title: 'Iphepha le-About / Ibali lethu',
    body: 'Yongeza iphepha le-About nenqobo ethi “Ibali lethu” ekhaya.',
    planNote: 'Ukhetho.',
  },
  storefront_shipping_page: {
    title: 'Iphepha lokuthumela',
    body: 'Iphepha le-/shipping elinemibhalo eneutral ongayihlela — ukuba uthumela ii-odolo.',
    planNote: 'Ukhetho.',
  },
  storefront_returns_page: {
    title: 'Iphepha lokubuyisela',
    body: 'Iphepha le-/returns lepolisi yakho yokubuyisela.',
    planNote: 'Ukhetho.',
  },
  storefront_faq_page: {
    title: 'Iphepha le-FAQ',
    body: 'Iphepha elifutshane le-FAQ ongalandise kamva.',
    planNote: 'Ukhetho.',
  },
  storefront_privacy_page: {
    title: 'Umthetho wobumfihlo',
    body: 'Iphepha lokuqala lobumfihlo elisebenzisa igama lesitolo kunye nexhumana.',
    planNote: 'Ukhetho.',
  },
  storefront_terms_page: {
    title: 'Imiqathango yesevisi',
    body: 'Iphepha lokuqala lemigomo ongayihlela nomcebisi wakho.',
    planNote: 'Ukhetho.',
  },
  storefront_articles_promo: {
    title: 'Iindaba kwisitolo',
    body: 'Bonisa iindaba kumenyu kunye nesethelo ekhaya xa upapasha.',
    planNote: 'Ukhetho.',
  },
  storefront_community_band: {
    title: 'Ibhanti yoluntu',
    body: 'Ibhanti ekugqibeleni ekhaya ikukhuthaza ukuba udalé i-akhawunti.',
    planNote: 'Ukhetho.',
  },
  storefront_cookie_notice: {
    title: 'Isaziso seecookies',
    body: 'Ibhena encinci yee-cookie; ibonakala nemiba i-analytics idinga i-cookies.',
    planNote: 'Ukhetho.',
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