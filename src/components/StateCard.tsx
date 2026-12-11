import type { ReactNode } from 'react';
import { CITIES } from '../data/cities';
import { fmtDist } from '../engine/format';
import { fill } from '../i18n';
import { usePlan } from '../state/PlanContext';
import { SpotFinding, SpotLocationOff, SpotOutside } from './brand';
import styles from './StateCard.module.css';

/** One empty / error state: icon, heading, one line, then its actions. */
export function StateCard({
  icon,
  warn = false,
  title,
  body,
  children,
  id,
}: {
  icon: ReactNode;
  warn?: boolean;
  title: string;
  body: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <section className={`v2-card state-card${warn ? ' warn' : ''} ${styles.modRoot}`} id={id} role="status" aria-live="polite">
      <span className="state-icon">{icon}</span>
      <h2>{title}</h2>
      <p>{body}</p>
      {children ? <div className="state-actions">{children}</div> : null}
    </section>
  );
}

/** Skeleton card while loops are being found (or the location is being fetched). */
export function LoadingCard({ text, id }: { text: string; id?: string }) {
  return (
    <div className={`v2-card loading-card ${styles.modRoot}`} aria-busy="true" role="status" aria-live="polite" id={id}>
      <span className="state-icon">
        <SpotFinding />
      </span>
      <span className="skel" style={{ width: '60%' }} />
      <span className="skel" style={{ width: '40%' }} />
      <span className="skel" style={{ width: '85%' }} />
      <span className="loading-text">{text}</span>
    </div>
  );
}

/**
 * The location states on the Plan sheet: finding you, location off (denied
 * or unavailable), and outside the cities we cover.
 */
export function LocationState() {
  const plan = usePlan();
  const { state, t, locMessage, locating } = plan;
  if (locating) return <LoadingCard text={t('v2Locating')} id="locState" />;
  if (!locMessage) return null;
  if (locMessage.kind === 'error') {
    return (
      <StateCard id="locState" icon={<SpotLocationOff />} title={t('v2LocOffTitle')} body={`${t('v2LocOffBody')} ${locMessage.text}`}>
        <button type="button" className="v2-btn v2-pri state-btn" onClick={plan.requestMyLocation}>
          {t('v2TryAgain')}
        </button>
        <button
          type="button"
          className="v2-btn v2-sec state-btn"
          onClick={() => {
            plan.setLocMessage(null);
            plan.setStartPickerOpen(true);
          }}
        >
          {t('v2ChooseCity')}
        </button>
      </StateCard>
    );
  }
  if (locMessage.kind === 'outside' && locMessage.fallbackCity) {
    const city = CITIES[locMessage.fallbackCity].name;
    return (
      <StateCard
        id="locState"
        warn
        icon={<SpotOutside />}
        title={t('v2OutsideTitle')}
        body={fill(t('v2OutsideBody'), { city, dist: fmtDist(state, locMessage.distKm ?? 0) })}
      >
        <button type="button" className="v2-btn v2-pri state-btn" onClick={() => plan.selectCity(locMessage.fallbackCity!)}>
          {fill(t('v2PlanIn'), { city })}
        </button>
        <button
          type="button"
          className="v2-btn v2-sec state-btn"
          onClick={() => {
            plan.setLocMessage(null);
            plan.setStartPickerOpen(true);
          }}
        >
          {t('v2BrowseCities')}
        </button>
      </StateCard>
    );
  }
  return null;
}
