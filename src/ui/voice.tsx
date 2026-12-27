import { useLang, useT } from '../i18n';
import { hush, speak, useCanSpeak } from '../lib/speech';
import { settings, useStore } from '../lib/store';
import { cx } from './bits';
import { VoiceIcon } from './icons';

/** Reads a text aloud, again and again if you like. Not there when this browser has no voice, or the voice is off. */
export function SayButton({ text }: { text: string }) {
  const lang = useLang();
  const t = useT();
  const { voice } = useStore(settings);
  if (!useCanSpeak(lang) || !voice) return null;
  return (
    <button type="button" className="round say" onClick={() => speak(text, lang)} aria-label={t('Read it to me', '读给我听')} title={t('Read it to me', '读给我听')}>
      <VoiceIcon size={18} />
    </button>
  );
}

/** Voice on or off. Switching it on reads `text` at once. */
export function VoiceSwitch({ text }: { text: string }) {
  const lang = useLang();
  const t = useT();
  const { voice } = useStore(settings);
  if (!useCanSpeak(lang)) return null;
  const label = voice ? t('Voice on', '朗读：开') : t('Voice off', '朗读：关');
  return (
    <button
      type="button"
      className={cx('chip-toggle', voice && 'chip-toggle-on')}
      aria-pressed={voice}
      aria-label={t('Read aloud', '朗读')}
      title={t('Read aloud', '朗读')}
      onClick={() => {
        settings.set({ voice: !voice });
        if (voice) hush();
        else speak(text, lang);
      }}
    >
      <VoiceIcon size={16} /> <span className="copy-tool-text">{label}</span>
    </button>
  );
}
