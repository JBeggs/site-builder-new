/** True when stored “area” is delivery scope copy, not a street or city name. */
export function isDeliveryScopeAreaLabel(area: string): boolean {
  const t = area.trim();
  if (!t) return false;
  if (/^online only/i.test(t)) return true;
  if (/nationwide|delivery across|ship(ping)? (nationwide|across)/i.test(t)) return true;
  if (/south africa/i.test(t) && t.length > 28) return true;
  return false;
}

export function formatShopReadyCtaPhrase(lang: 'en' | 'af' | 'zu' | 'xh', cta: string): string {
  const t = cta.trim().replace(/\?$/,'');
  const lower = t.toLowerCase();
  const fixed: Record<string, Record<'en' | 'af' | 'zu' | 'xh', string>> = {
    'shop now': {
      en: 'Ready to shop?',
      af: 'Gereed om te koop?',
      zu: 'Ukulungele ukuthenga?',
      xh: 'Ukulungele ukuthenga?',
    },
    'get in touch': {
      en: 'Ready to get in touch?',
      af: 'Gereed om kontak te maak?',
      zu: 'Ukulungele ukusithinta?',
      xh: 'Ukulungele ukusithinta?',
    },
  };
  if (fixed[lower]) return fixed[lower][lang];
  const phrase = t.charAt(0).toLowerCase() + t.slice(1);
  return (
    {
      en: `Ready to ${phrase}?`,
      af: `Gereed om ${phrase}?`,
      zu: `Ukulungele uku-${phrase}?`,
      xh: `Ukulungele uku-${phrase}?`,
    }[lang]
  );
}