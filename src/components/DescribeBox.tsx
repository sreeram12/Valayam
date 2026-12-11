import { useState } from 'react';
import { usePlan } from '../state/PlanContext';
import styles from './DescribeBox.module.css';

/** "Or describe it": free text parsed into the same controls (time, mode, interests, pace…). */
export default function DescribeBox() {
  const { state, t, applyDescribe, clearParsedChip } = usePlan();
  const [value, setValue] = useState('');
  const fill = () => {
    if (value.trim()) applyDescribe(value);
  };
  return (
    <section className={`filter-sec ${styles.modRoot}`}>
      <label htmlFor="describeInput" className="v2-lbl">
        {t('v2DescribeIt')}
      </label>
      <textarea
        id="describeInput"
        className="describe-input"
        rows={2}
        placeholder={t('v2DescribePh')}
        autoComplete="off"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            fill();
          }
        }}
      />
      <button type="button" className="v2-btn v2-sec describe-btn" id="describeBtn" onClick={fill} disabled={!value.trim()}>
        {t('describeBtn')}
      </button>
      <div className="parsed-chips" id="parsedChips" aria-live="polite">
        {state.parsed.length ? <span className="parsed-heard">{t('heard')}</span> : null}
        {state.parsed.map((chip) => (
          <span className="pchip" key={`${chip.kind}-${chip.label}`}>
            {chip.label}
            <button type="button" aria-label={`Remove ${chip.label}`} onClick={() => clearParsedChip(chip)}>
              ×
            </button>
          </span>
        ))}
      </div>
      {state.describeNote ? (
        <p className="filter-hint" id="describeNote" role="status">
          {state.describeNote}
        </p>
      ) : null}
    </section>
  );
}
