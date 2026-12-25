import { type ReactNode, useEffect, useRef, useState } from 'react';
import { settings, useStore } from '../lib/store';
import type { Stage, StageOptions, ViewName } from '../view/Stage';
import { useT } from '../i18n';
import { cx } from './bits';
import { EyeIcon, GogglesIcon } from './icons';

// three.js is most of the download. Loading it on its own lets the page show its words first.
// It is asked for right away on every page, so a later page never has to wait for it.
const drawing = import('../view/Stage');
drawing.catch(() => {
  /* each stage says so itself */
});

interface Props {
  options?: StageOptions;
  /** Called with the stage when it is ready, and with null when it goes away. */
  onReady: (stage: Stage | null) => void;
  /** Small drawing-title text in the corner, like the title block of a plan. */
  sheet?: string;
  /** Angle the "look from the front again" button returns to. */
  homeView?: ViewName;
  stage: Stage | null;
  className?: string;
  /** Extra buttons for the tool corner. */
  tools?: ReactNode;
  /** Controls under the cube. */
  children?: ReactNode;
}

/** The blue drawing board with the 3D cube on it. */
export function CubeStage({ options, onReady, sheet, homeView = 'home', stage, className, tools, children }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<'load' | 'draw' | null>(null);
  const s = useStore(settings);
  const t = useT();
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    let made: Stage | null = null;
    let gone = false;
    drawing.then(
      (view) => {
        if (gone) return;
        try {
          made = new view.Stage(host.current!, { ...options, skin: settings.get().xray ? 'xray' : settings.get().skin });
          ready.current(made);
        } catch {
          setFailed('draw');
        }
      },
      () => {
        if (!gone) setFailed('load');
      },
    );
    return () => {
      gone = true;
      ready.current(null);
      made?.dispose();
    };
    // The stage is built once; later changes go through its methods.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    stage?.setSkin(s.xray ? 'xray' : s.skin);
  }, [stage, s.xray, s.skin]);

  return (
    <section className={cx('stage', className)} aria-label={t('3D cube', '3D 魔方')}>
      <div className="stage-board">
        <div className="stage-canvas" ref={host} />
        {failed && (
          <p className="stage-fail">
            {failed === 'draw'
              ? t('This browser cannot draw 3D here. Try another browser, or switch on WebGL.', '这个浏览器不能显示 3D。换一个浏览器试试，或者打开 WebGL。')
              : t('The 3D cube did not load. Check the internet, then reload the page.', '3D 魔方没有加载出来。检查一下网络，然后刷新页面。')}
          </p>
        )}
        {sheet && <span className="stage-sheet">{sheet}</span>}
        <div className="stage-tools">
          <button type="button" className={cx('tool', s.xray && 'tool-on')} aria-pressed={s.xray} onClick={() => settings.set({ xray: !s.xray })} title={t('X-ray goggles: show each size as a color', '透视眼镜：每种厚度显示成一种颜色')}>
            <GogglesIcon />
            <span>{t('X-ray', '透视')}</span>
          </button>
          <button type="button" className="tool" onClick={() => stage?.setView(homeView)} title={t('Look from the front again', '回到正面')}>
            <EyeIcon />
            <span>{t('Front', '正面')}</span>
          </button>
          {tools}
        </div>
      </div>
      {children}
    </section>
  );
}
