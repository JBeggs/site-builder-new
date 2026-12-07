import type { UiKey } from './onboarding-ui';

/** Full isiXhosa UI copy for scripted onboarding. */
export const xh: Record<UiKey, string> = {
  startOver: 'Qala ngaphambili',
  startOverConfirm: 'Qala ngaphambili? Oku kucima izimpendulo zakho de kube ngoku.',
  startOverHint: 'Kucima incoko yokuseta kuphela — hayi isayithi yakho epapashiweyo.',
  resetMySite: 'Seta kwakhona isayithi yam',
  resetExplain:
    'Imali engu-R{fee} kanye kuphela. Sakha kwakhona uyilo lwesayithi kunye nokuseta ngokutsha. I-akhawunti, inkampani, iphulo kunye nesizinda siyahlala zifana.',
  resetConfirmDialog:
    'Seta kwakhona isayithi yakho nge-R{fee} kanye? Siyaqala ukuseta ngokutsha. I-akhawunti, inkampani, iphulo kunye nesizinda siyagcinwa.',
  resetPendingMessage: 'Isicelo sokuseta kwakhona sithunyelwe — siyaqinisekisa intlawulo nokuseta kwakhona.',
  resetRemoveProducts: 'Cima namkhiqizo wam',
  shiftEnterNewLine: 'Shift+Enter umjikelo omtsha',
  reviewTitle: 'Uphononongo lokugqibela',
  reviewSubtitle:
    'Hlela nantoni na ngaphambi kokupapasha. Iinkcukacha zigcinwa ngesiNgesi kwisayithi ebukhoma.',
  ownerEmail: 'I-imeyile ye-akhawunti yomnini',
  ownerPassword: 'Iphasiwedi yomnini',
  companyName: 'Igama lenkampani',
  contactEmail: 'I-imeyile yokunxulumana',
  whatYouSell: 'Into oyithengisayo',
  address: 'Idilesi',
  brandColor: 'Umbala welogo',
  layout: 'Umqondiso welekhodi',
  launch: 'Qalisa isayithi yam',
  backToChat: 'Buyela encokweni',
  jumpReview: 'Yiya kophononongo',
  collectedDetails: 'Iinkcukacha eziqokeleiweyo',
  assistantTitle: 'Umncedisi wokuseta isayithi',
  assistantSubtitle: 'Phendula umbuzo omnye ngexesha — ndiya kuphendula ngesiXhosa.',
  inputPlaceholder: 'Chwetheza impendulo yakho…',
  quickOptionsHint: 'Cofa inketho okanye chwetheza ngezantsi',
  ownerEmailTypePrompt: 'Kulungile — chwetheza idilesi ye-imeyile oyifunayo ye-akhawunti yakho yomnini.',
  ownerEmailExampleTap:
    'Elo qhosho lisimzekelo kuphela. Chwetheza idilesi ye-imeyile yangempela oyifunayo.',
  ownerEmailInvalid:
    'Ayibonakali njenge-imeyile. Nceda uchwetheze enjenge-gama@example.com.',
  contactPhoneInvalid:
    'Ayibonakali njengenombolo yefowuni yoMzantsi Afrika. Zama u-082 123 4567 okanye u-+27 82 123 4567.',
  socialUrlInvalid:
    'Ayibonakali njengekhonkco lewebhu. Namathisela i-URL epheleleyo njenge-https://example.com/page.',
  companyNameTypePrompt: 'Lithini igama lenkampani okanye evenkile yakho? Chwetheza ngezantsi.',
  businessTypeTypePrompt: 'Sixele into oyithengisayo okanye enikwayo ngamagama akho.',
  brandColorTypePrompt: 'Chwetheza umbala welogo njenge-hex, umz. #4F46E5',
  logoDescribePrompt: 'Chaza i-logo ngokufutshane, okanye yeqa okwangoku.',
  typeYourAnswer: 'Chwetheza impendulo yakho ngezantsi.',
  addressIntroPrompt:
    'Uhlala phi? Chwetheza umgama, ilali, isixeko kunye nekhowudi yeposi kwisinye umyalezo — okanye cofa Ukusebenza ku-intanethi kuphela ukuba awunadilesi yomgama.',
  addressStreetPrompt: 'Yeyiphi idilesi yomgama wakho?',
  addressSuburbPrompt: 'Liphi ilali lakho? (Cofa Yeqa ukuba akuyomfuneko)',
  addressCityPrompt: 'Liphi isixeko okanye idolophu?',
  addressPostalPrompt: 'Yeyiphi ikhowudi yeposi? (Cofa Yeqa ukuba ayifuneki)',
  contactIntroPrompt:
    'Zeziphi i-imeyile kunye/okanye ifowuni abathengi baya kubona? Chwetheza ngezantsi (enye okanye zombini).',
  contactTypeDetailsPrompt: 'Chwetheza i-imeyile kunye/okanye inombolo yefowuni abathengi baya kuyibona.',
  contactEmailPrompt: 'Yeyiphi i-imeyile yokunxulumana abathengi baya kuyibona?',
  contactPhonePrompt: 'Yeyiphi inombolo yefowuni abathengi baya kuyibona?',
  contactSkipOption: 'Yeqa',
  useOwnerEmailContact: 'Sebenzisa i-imeyile yomnini',
  useGmailIntentLabel: 'Sebenzisa i-Gmail endijonge yonke imihla',
  typeCompanyNameIntentLabel: 'Chwetheza igama lenkampani yam',
  socialSkipOption: 'Yeqa okwangoku',
  socialFacebookIntent: 'Yongeza ikhonkco le-Facebook',
  socialInstagramIntent: 'Yongeza ikhonkco le-Instagram',
  socialUrlPrompt: 'Namathisela ikhonkco elipheleleyo (liqala nge-https://).',
  productsIntroPrompt:
    'Yongeza into oyithengisayo kwivenkile yakho. Chwetheza igama lomkhiqizo, okanye cofa Ndiza kongeza imikhiqizo kamva.',
  productsIntroServicesPrompt:
    'Yongeza inkonzo okanye ukubhukisha kwisayithi yakho. Chwetheza igama lenkonzo, okanye cofa Ndiza kongeza imikhiqizo kamva.',
  productsNamePrompt: 'Libizwa nani eli mkhiqizo?',
  productsNameServicesPrompt: 'Lubizwa nani olu nqununu lenkonzo?',
  productsPricePrompt: 'Litsho malini kwi-ZAR (amanani kuphela, umz. 199 okanye 199.50)?',
  productsDescriptionPrompt: 'Chaza ngamagama akho (imivakalancinci embalwa).',
  productsDescriptionConfirmPrompt:
    'Nanku uhlahlo olusiseko oluvela kuphela kwento oyichwethezileyo. Hlela encokweni okanye cofa Sebenzisa le nkcazo.',
  productsPhotoPrompt:
    'Ukungafuneki: namathisela umyalezo wefoto yomkhiqizo ukuba incoko yakho ivumela, okanye cofa Yeqa.',
  productsStockPrompt:
    'Ukungafuneki: bhala ubungakanani besitokhwe okanye iinguqu (umz. Usayizi S/M/L), okanye cofa Yeqa.',
  productsAfterItemPrompt: 'Umkhiqizo ugcinwe. Yongeza omnye okanye gqiba ukuseta.',
  productsAddLater: 'Ndiza kongeza imikhiqizo kamva',
  productsAddAnother: 'Yongeza omnye umkhiqizo',
  productsUseDraftDescription: 'Sebenzisa le nkcazo',
  moreLanguagesNeedAi:
    'Iilwimi ezininzi zisebenza ngokupheleleyo xa i-AI_API_KEY misiwe (umz. i-Google Gemini yasimahla). Sizakuqhubeka ngesiXhosa/ulimi olukhethiweyo xa i-AI ikhona.',
  accountEmailPrompt: 'Yeyiphi i-imeyile esiyisebenzisele i-akhawunti yakho yomnini?',
  accountPasswordPrompt: 'Khetha iphasiwedi ngezantsi — ayizukubonakala kwimbali yencoko.',
  passwordFieldPlaceholder: 'Yenza iphasiwedi eqinile',
  savePassword: 'Gcina iphasiwedi',
  passwordSaved: 'Iphasiwedi igcinwe ngokukhuselekileyo',
  micUnavailableTooltip:
    'Ukuchwetheza ngezwi kufuna i-Chrome okanye i-Edge. Ungasenza ukuchwetheza impendulo yakho.',
  micRecordNoTranscribe:
    'Sirekhode ingxolo, kodwa lo bhrawuza awukwazi ukuguqula intetho. Nceda uchwetheze impendulo yakho.',
};