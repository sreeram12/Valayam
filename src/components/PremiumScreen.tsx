import { usePlan } from '../state/PlanContext';
import styles from './PremiumScreen.module.css';

void styles;

const FEATURES: { label: string; soon?: boolean }[] = [
  { label: 'Time-boxed loops in all 18 cities' },
  { label: 'Realistic stop times & ticket costs' },
  { label: 'Linger re-planning — back on time, even if you stay longer' },
  { label: 'Live weather, routing & construction checks', soon: true },
  { label: 'Offline city packs', soon: true },
  { label: 'Multiple loop options per plan', soon: true },
  { label: 'Pace alerts & leave-now foresight', soon: true },
  { label: 'Live vehicle locations (bike-share & transit)', soon: true },
  { label: 'Audio cues while you ride', soon: true },
  { label: 'Saved loops & history', soon: true },
];

export default function PremiumScreen() {
  const { upgradeOpen, setUpgradeOpen } = usePlan();
  if (!upgradeOpen) return null;
  return (
    <div className={`sheet-overlay above open ${styles.modRoot}`} id="upgradeSheet" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
      <div className="sheet">
        <h2 id="upgradeTitle">Premium</h2>
        <p className="up-note">One simple choice. Both paid plans include everything — no feature is held back from Lifetime.</p>
        <div className="plan-card">
          <div className="plan-top">
            <span className="plan-name">Free</span>
            <span className="plan-price">$0</span>
          </div>
          <p className="plan-desc">The full core loop planner — plan a loop in any city, with realistic stop times and ticket costs.</p>
          <span className="plan-current">Your current plan</span>
        </div>
        <div className="plan-card">
          <div className="plan-top">
            <span className="plan-name">Monthly</span>
            <span className="plan-price">
              $3.99 <small>/ month</small>
            </span>
          </div>
          <p className="plan-desc">Everything in Premium, billed monthly. Cancel any time.</p>
          <button type="button" className="plan-btn" disabled>
            Coming soon
          </button>
        </div>
        <div className="plan-card best">
          <div className="plan-top">
            <span className="plan-name">Lifetime</span>
            <span className="plan-price">$50 <small>once</small></span>
          </div>
          <p className="plan-desc">Everything in Premium, forever — including live features as they arrive. No subscription.</p>
          <p className="plan-note">Best value — pays for itself in about 12 months of Monthly</p>
          <button type="button" className="plan-btn" disabled>
            Coming soon
          </button>
        </div>
        <h3 className="incl-title">Everything in Premium</h3>
        <ul className="feat-list">
          {FEATURES.map((feature) => (
            <li key={feature.label}>
              <span>{feature.label}</span>
              {feature.soon ? <span className="soon-tag">Coming soon</span> : null}
            </li>
          ))}
        </ul>
        <div className="why-block">
          <p className="why-q">Why not just ask Google Maps?</p>
          <h3>Google Maps gives you ideas. We give you a finished plan.</h3>
          <p className="why-body">
            Ask Maps is great for discovering places and getting directions. But it isn't a dedicated loop planner built to fit stops, travel time and
            entry costs into exactly the time you have — and if you linger somewhere, nothing automatically re-plans the rest of your loop around your
            back-by time. That's the whole job here: a finished loop that fits your clock, your budget for tickets, and the hills and weather on the
            day — and quietly re-plans if you stay somewhere longer.
          </p>
        </div>
        <div className="field" style={{ marginTop: 20 }}>
          <button type="button" className="icon-btn" onClick={() => setUpgradeOpen(false)}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
