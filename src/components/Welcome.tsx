import { useEffect, useRef } from 'react';
import { usePlan } from '../state/PlanContext';
import { BrandBadge } from './brand';
import { ArrowRightIcon, CheckIcon, ClockIcon, PinIcon } from './icons';
import { LanguageButton } from './StartBar';
import styles from './Welcome.module.css';

/**
 * The drawing at the top, in the "Around the block" language of the logo:
 * a grid of city blocks, a loop that follows the streets past a park, a
 * gallery and a viewpoint, and the coral start dot where it begins and ends.
 */
const STREET_BLOCKS = [-10, 56, 122, 188, 254, 320, 386].flatMap((x) => [2, 68, 134, 200, 266, 332].map((y) => [x, y] as const));

function WelcomeArt() {
  const { t } = usePlan();
  const stops = [
    { x: 114, y: 170, label: t('v2Park'), lx: 138, ly: 175, anchor: 'start' as const, icon: (
      <>
        <path d="M12 3l5 7h-3l4 6H6l4-6H7z" />
        <path d="M12 16v5" />
      </>
    ) },
    { x: 214, y: 126, label: t('v2Gallery'), lx: 214, ly: 165, anchor: 'middle' as const, icon: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M4 16l5-5 4 4 2-2 5 5" />
        <circle cx="15.5" cy="9.5" r="1.5" />
      </>
    ) },
    { x: 312, y: 159, label: t('v2Viewpoint'), lx: 330, ly: 216, anchor: 'middle' as const, icon: (
      <>
        <path d="M3 19l6-9 4 5 3-3 5 7z" />
        <circle cx="17" cy="6" r="2" />
      </>
    ) },
  ];
  return (
    <svg className="welcome-art" viewBox="0 0 390 380" preserveAspectRatio="xMidYMid slice" role="img" aria-label={t('v2WelcomeArt')}>
      <defs>
        <linearGradient id="welcomeHeroGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-hero-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-hero-to)' }} />
        </linearGradient>
      </defs>
      <rect width="390" height="380" fill="url(#welcomeHeroGradient)" />
      {STREET_BLOCKS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="50" height="50" rx="12" fill="#FFFFFF" fillOpacity={x === 56 && y === 134 ? 0.24 : 0.09} />
      ))}
      <path
        className="welcome-loop"
        d="M180 258 H114 V126 H312 V192 H246 V258 Z"
        stroke="var(--color-hero-ink)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g fill="var(--color-hero-ink)" fontFamily="Archivo, sans-serif" fontSize="13" fontWeight="700">
        {stops.map((stop) => (
          <g key={stop.label}>
            <circle cx={stop.x} cy={stop.y} r="21" />
            <text x={stop.lx} y={stop.ly} textAnchor={stop.anchor}>
              {stop.label}
            </text>
          </g>
        ))}
        <text x="180" y="290" textAnchor="middle">
          {t('v2StartFinish')}
        </text>
      </g>
      <g fill="none" stroke="var(--color-hero)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {stops.map((stop) => (
          <g key={stop.label} transform={`translate(${stop.x - 11} ${stop.y - 11}) scale(0.9167)`}>
            {stop.icon}
          </g>
        ))}
      </g>
      <circle cx="180" cy="258" r="12" fill="var(--color-sun)" stroke="var(--color-hero-ink)" strokeWidth="4" />
    </svg>
  );
}

/** First launch only: what Valayam does, then straight to Plan. */
export default function Welcome() {
  const { t, finishWelcome } = usePlan();
  const ctaRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    ctaRef.current?.focus({ preventScroll: true });
  }, []);
  const [before, after] = t('v2WelcomeBody').split('{circle}');
  const steps = [
    { icon: <ClockIcon size={22} />, text: t('v2Step1') },
    { icon: <PinIcon size={22} />, text: t('v2Step2') },
    { icon: <CheckIcon size={22} />, text: t('v2Step3') },
  ];
  return (
    <div className={`welcome ${styles.modRoot}`} id="welcome" role="region" aria-labelledby="welcomeTitle">
      <div className="welcome-inner">
        <div className="welcome-hero">
          <WelcomeArt />
          <div className="welcome-top">
            <span className="welcome-brand">
              <BrandBadge size={30} />
              Valayam
            </span>
            <LanguageButton onDark />
          </div>
        </div>
        <div className="welcome-sheet">
          <p className="welcome-kicker">{t('v2WelcomeKicker')}</p>
          <h1 className="welcome-title" id="welcomeTitle">
            {t('v2WelcomeTitle')}
          </h1>
          <p className="welcome-body">
            {before}
            {after != null ? (
              <>
                <em>{t('v2Circle')}</em>
                {after}
              </>
            ) : null}
          </p>
          <ol className="welcome-steps">
            {steps.map((step) => (
              <li key={step.text}>
                <span className="welcome-step-icon" aria-hidden="true">
                  {step.icon}
                </span>
                <span>{step.text}</span>
              </li>
            ))}
          </ol>
          <div className="welcome-cta">
            <button type="button" className="v2-btn v2-pri v2-big" id="welcomeGo" ref={ctaRef} onClick={finishWelcome}>
              {t('v2LetsGo')}
              <ArrowRightIcon />
            </button>
            <p className="welcome-foot">{t('v2WelcomeFoot')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
