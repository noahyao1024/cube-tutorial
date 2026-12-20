export type Lang = 'en' | 'zh';

/** The language to start in: ?lang=zh or ?lang=en in the address, else the browser's first language. */
export function detectLang(): Lang {
  try {
    const asked = new URLSearchParams(window.location.search).get('lang');
    if (asked === 'zh' || asked === 'en') return asked;
    const first = navigator.languages?.[0] ?? navigator.language ?? '';
    return /^zh\b/i.test(first) ? 'zh' : 'en';
  } catch {
    return 'en';
  }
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
