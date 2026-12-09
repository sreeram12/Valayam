import { useState } from 'react';
import { usePlan } from '../state/PlanContext';
import styles from './DescribeBox.module.css';

void styles;

export default function DescribeBox() {
  const { state, t, applyDescribe, clearParsedChip } = usePlan();
  const [value, setValue] = useState('');
  const fill = () => {
    if (value.trim()) applyDescribe(value);
  };
  return (
    <div className={`field ${styles.modRoot}`}>
      <label htmlFor="describeInput">{t('describe')}</label>
      <div className="describe-row">
        <input
          id="describeInput"
          type="text"
          placeholder={t('describePh')}
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') fill();
          }}
        />
        <button type="button" id="describeBtn" onClick={fill}>
          {t('describeBtn')}
        </button>
      </div>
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
      <div className="describe-note" id="describeNote" role="status" hidden={!state.describeNote}>
        {state.describeNote}
      </div>
      <p className="hint">Optional — the controls above do exactly the same job.</p>
    </div>
  );
}
