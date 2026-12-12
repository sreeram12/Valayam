import { useState } from 'react';
import { usePlan } from '../../state/PlanContext';
import { readStored, STORAGE_KEYS, writeStored } from '../../state/storage';
import { trackUsage } from '../../state/usage';

/**
 * One quiet question under a loop's details: was it useful? Asked until
 * answered once on this device; the answer is only counted (see usage.ts).
 */
export function LoopFeedback() {
  const { t } = usePlan();
  const [answered, setAnswered] = useState(() => readStored(STORAGE_KEYS.loopFeedback) != null);
  const [thanked, setThanked] = useState(false);
  if (answered && !thanked) return null;

  const answer = (useful: boolean) => {
    trackUsage(useful ? 'feedback-up' : 'feedback-down');
    writeStored(STORAGE_KEYS.loopFeedback, useful ? 'up' : 'down');
    setAnswered(true);
    setThanked(true);
  };

  return (
    <div className="loop-feedback" role="group" aria-label={t('v2FeedbackAsk')}>
      {thanked ? (
        <p className="loop-feedback-thanks" role="status">
          {t('v2FeedbackThanks')}
        </p>
      ) : (
        <>
          <span className="loop-feedback-ask">{t('v2FeedbackAsk')}</span>
          <span className="loop-feedback-btns">
            <button type="button" className="v2-btn v2-sec tl-small" id="feedbackYes" onClick={() => answer(true)}>
              {t('v2FeedbackYes')}
            </button>
            <button type="button" className="v2-btn v2-sec tl-small" id="feedbackNo" onClick={() => answer(false)}>
              {t('v2FeedbackNo')}
            </button>
          </span>
        </>
      )}
    </div>
  );
}
