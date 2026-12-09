import { usePlan } from '../state/PlanContext';
import styles from './Toast.module.css';

void styles;

export default function Toast() {
  const { toastMessage, toastVisible } = usePlan();
  return (
    <div className={`toast${toastVisible ? ' show' : ''} ${styles.modRoot}`} id="toast" role="status" aria-live="polite">
      {toastMessage}
    </div>
  );
}
