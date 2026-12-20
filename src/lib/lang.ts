export type Lang = 'en' | 'zh';

/** The language to start in: English, unless the address asks for another with ?lang=zh. */
export function detectLang(): Lang {
  return askedLang() ?? 'en';
}

/** The language named in the address, if any. It wins over a saved choice. */
export function askedLang(): Lang | null {
  try {
    const asked = new URLSearchParams(window.location.search).get('lang');
    return asked === 'zh' || asked === 'en' ? asked : null;
  } catch {
    return null;
  }
}
