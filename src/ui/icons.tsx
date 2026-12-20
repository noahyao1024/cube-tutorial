import type { ReactNode } from 'react';

function Icon({ children, size = 22 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const PlayIcon = () => (
  <Icon>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </Icon>
);
export const PauseIcon = () => (
  <Icon>
    <path d="M8 5v14M16 5v14" strokeWidth="3.4" />
  </Icon>
);
export const StepForwardIcon = () => (
  <Icon>
    <path d="M6 5v14l9-7z" fill="currentColor" />
    <path d="M18.5 5v14" />
  </Icon>
);
export const StepBackIcon = () => (
  <Icon>
    <path d="M18 5v14l-9-7z" fill="currentColor" />
    <path d="M5.5 5v14" />
  </Icon>
);
export const RestartIcon = () => (
  <Icon>
    <path d="M4 12a8 8 0 1 0 2.6-5.9" />
    <path d="M4 4v5h5" />
  </Icon>
);
export const UndoIcon = () => (
  <Icon>
    <path d="M9 7 4 12l5 5" />
    <path d="M4 12h10a6 6 0 0 1 0 12" transform="translate(0 -5)" />
  </Icon>
);
export const ArrowRightIcon = () => (
  <Icon>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Icon>
);
export const ArrowLeftIcon = () => (
  <Icon>
    <path d="M20 12H5M11 6l-6 6 6 6" />
  </Icon>
);
export const CheckIcon = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth="3" />
  </Icon>
);
export const StarIcon = ({ size, filled = true }: { size?: number; filled?: boolean }) => (
  <Icon size={size}>
    <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" fill={filled ? 'currentColor' : 'none'} />
  </Icon>
);
export const ShuffleIcon = () => (
  <Icon>
    <path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4" />
    <path d="m18 4 3 3-3 3M18 14l3 3-3 3" />
  </Icon>
);
export const WandIcon = () => (
  <Icon>
    <path d="m5 19 10-10" strokeWidth="3" />
    <path d="M18 3v4M16 5h4M20 11v3M18.5 12.5h3M10 3.5v2M9 4.5h2" strokeWidth="2" />
  </Icon>
);
export const SoundIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z" fill="currentColor" />
    {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
  </Icon>
);
/** Lab goggles: the X-ray switch. */
export const GogglesIcon = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 10.5h2M24 10.5h2" />
    <rect x="4" y="6" width="9" height="10" rx="4" />
    <rect x="15" y="6" width="9" height="10" rx="4" />
    <path d="M13 10c.7-.6 1.3-.6 2 0" />
  </svg>
);
export const EyeIcon = () => (
  <Icon>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.6" fill="currentColor" />
  </Icon>
);
/** Turn the whole cube: `left` matches the move y, otherwise y'. */
export const CubeTurnIcon = ({ left }: { left: boolean }) => (
  <Icon>
    <g transform={left ? undefined : 'matrix(-1 0 0 1 24 0)'}>
      <path d="M20 9.5C18.5 7 15.5 5.5 12 5.5S5.5 7 4 9.5" />
      <path d="M3.5 5v5h5" />
      <rect x="8.5" y="11.5" width="7" height="7" rx="1.5" />
    </g>
  </Icon>
);
export const ArrowHintIcon = () => (
  <Icon>
    <path d="M5 16c1-6 6-9 13-8" />
    <path d="m14 4.5 4.5 3.5-4 4" />
  </Icon>
);
export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
/** An open hand: do it with your own hands, on your own cube. */
export const HandIcon = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M8 13V5.6a1.5 1.5 0 0 1 3 0V11" />
    <path d="M11 10.6V4a1.5 1.5 0 0 1 3 0v6.6" />
    <path d="M14 10.6V5.6a1.5 1.5 0 0 1 3 0V13" />
    <path d="M17 9.6a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1.3a6 6 0 0 1-4.5-2.1L4 15.6a1.6 1.6 0 0 1 2.4-2.1L8 15.4" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon size={18}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);
/** A speech bubble: read it aloud. */
export const VoiceIcon = ({ size = 20 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M4.5 5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5V16h-1a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
    <path d="M8.5 9.5h7M8.5 12.5h4.5" />
  </Icon>
);
