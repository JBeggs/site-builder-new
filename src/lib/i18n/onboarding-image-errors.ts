import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

const EN: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Image service key not set up yet. Ask your site admin to configure it, or upload your own image.',
  image_model_unavailable: 'Image model not available right now. Try again in a few minutes.',
  image_allowance_exceeded: 'Daily AI edit limit reached for your plan.',
  image_timeout: 'Request timed out — try again.',
  image_content_filtered:
    'The image was blocked by the content filter. Try different wording or upload your own.',
  image_run_failed:
    'The image agent run did not finish successfully. Try again or upload your own image.',
  image_provider_error: 'Image generation failed. Try again or upload your own.',
};

const AF: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Beeldverskaffer-sleutel is nog nie opgestel nie. Vra jou werfadmin, of laai jou eie beeld op.',
  image_model_unavailable: 'Beeldmodel is nie nou beskikbaar nie. Probeer oor ’n paar minute weer.',
  image_allowance_exceeded: 'Daaglikse KI-redigeerlimiet vir jou plan is bereik.',
  image_timeout: 'Versoek het uitgetel — probeer weer.',
  image_content_filtered:
    'Die beeld is deur die inhoudfilter geblokkeer. Probeer ander woorde of laai jou eie op.',
  image_run_failed:
    'Die beeldagent-loop het nie suksesvol klaar gemaak nie. Probeer weer of laai jou eie beeld op.',
  image_provider_error: 'Beeldgenerering het misluk. Probeer weer of laai jou eie op.',
};

const ZU: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Ukhiye wensiza lwezithombe awukamiswanga. Buza umlawuli wesayithi, noma layisha isithombe sakho.',
  image_model_unavailable: 'Imodeli yezithombe ayitholakali manje. Zama futhi emizuzwini embalwa.',
  image_allowance_exceeded: 'Umkhawulo wezilungiso ze-AI wansuku zonke weplani lakho usufinyelelwe.',
  image_timeout: 'Isicelo siphelelwe yisikhathi — zama futhi.',
  image_content_filtered:
    'Isithombe sivinjelwe isihlungi sokuqukethwe. Zama amagama ahlukile noma layisha okwakho.',
  image_run_failed:
    'I-agent yezithombe ayiqedanga ngempumelelo. Zama futhi noma layisha isithombe sakho.',
  image_provider_error: 'Ukwenza isithombe kuhlulekile. Zama futhi noma layisha okwakho.',
};

const XH: Record<AiImageErrorCode, string> = {
  image_api_key_missing:
    'Isitshixo senkonzo yemifanekiso asikamiswanga. Buza umlawuli wesayithi, okanye layisha eyakho.',
  image_model_unavailable: 'Imodeli yemifanekiso ayifumaneki ngoku. Zama kwakhona emva kwexeshana.',
  image_allowance_exceeded: 'Umda wemihlelo ye-AI yemihla ngemihla weplani yakho ufikelelwe.',
  image_timeout: 'Isicelo siphelelwe lixesha — zama kwakhona.',
  image_content_filtered:
    'Umfanekiso uvalelwe ngumphanda wokuqukethwe. Zama amagama ahlukileyo okanye layisha eyakho.',
  image_run_failed:
    'Umjelo we-agent yemifanekiso awugqibanga ngempumelelo. Zama kwakhona okanye layisha eyakho.',
  image_provider_error: 'Ukwenza umfanekiso akuphumelelanga. Zama kwakhona okanye layisha eyakho.',
};

const TABLE: Record<ScriptedChatLang, Record<AiImageErrorCode, string>> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

export function onboardingImageErrorMessage(
  lang: string | undefined,
  code: AiImageErrorCode
): string {
  const table = TABLE[asScriptedChatLang(lang)] ?? EN;
  return table[code] ?? EN[code];
}