import { useEffect, useRef } from 'react';
import type { Plan } from '../state/PlanContext';
import { isNativeApp } from './platform';

/** What Android's back button should do next, most specific first. */
export type BackAction = 'close-overlay' | 'show-results' | 'show-plan' | 'leave-app';

export function backActionFor(
  plan: Pick<Plan, 'screen' | 'onRoute' | 'welcomeSeen'>,
  overlayOpen: boolean,
): BackAction {
  if (overlayOpen) return 'close-overlay';
  // During a loop the On-the-loop screen *is* the loop: back leaves the app
  // and keeps the loop running, rather than ending it by accident.
  if (plan.onRoute.active) return 'leave-app';
  // Welcome is the first screen there is: nothing to go back to.
  if (!plan.welcomeSeen) return 'leave-app';
  if (plan.screen === 'details') return 'show-results';
  if (plan.screen === 'results') return 'show-plan';
  return 'leave-app';
}

/** A dialog or the language menu: the things Escape closes. */
function openOverlay(): HTMLElement | null {
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
  return dialogs[dialogs.length - 1] ?? document.getElementById('langMenu');
}

function pressEscapeIn(element: HTMLElement) {
  // Dialogs close on an Escape keydown that reaches them (the top-most one
  // only); the language menu listens on the document.
  const target = element.contains(document.activeElement) ? (document.activeElement as HTMLElement) : element;
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}

/**
 * Android back button: close the open dialog or menu, then step back
 * Details → Results → Plan, and only then leave the app (minimised, the way Android apps normally behave). No-op on the
 * website, where the browser owns the back button.
 */
export function useBackButton(plan: Plan): void {
  const planRef = useRef(plan);
  useEffect(() => {
    planRef.current = plan;
  });

  useEffect(() => {
    if (!isNativeApp()) return;
    let removed = false;
    let remove: (() => void) | null = null;
    void import('@capacitor/app').then(({ App }) =>
      App.addListener('backButton', () => {
        const current = planRef.current;
        const overlay = openOverlay();
        switch (backActionFor(current, overlay !== null)) {
          case 'close-overlay':
            pressEscapeIn(overlay!);
            break;
          case 'show-results':
            current.showResults();
            break;
          case 'show-plan':
            current.showPlanView();
            break;
          case 'leave-app':
            void App.minimizeApp();
            break;
        }
      }).then((handle) => {
        if (removed) void handle.remove();
        else remove = () => void handle.remove();
      }),
    );
    return () => {
      removed = true;
      remove?.();
    };
  }, []);
}
