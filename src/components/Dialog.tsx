import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  id: string;
  /** id of the heading that names the dialog. */
  labelledBy: string;
  /** Extra classes on the overlay (e.g. "above" to stack over another dialog). */
  className?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Modal dialog shell: the overlay + sheet markup the styles expect, plus the
 * keyboard behaviour a modal owes its users — focus moves in on open, Tab
 * stays inside, Escape closes, and focus returns to whatever opened it.
 * Render it only while open (mount = open).
 */
export default function Dialog({ id, labelledBy, className, onClose, children }: Props) {
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const sheet = sheetRef.current;
    const first = sheet?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? sheet)?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      // Handled here, on the dialog that has focus, so only the top-most
      // of two stacked dialogs closes.
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const focusable = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className={`sheet-overlay open${className ? ` ${className}` : ''}`}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
    >
      <div className="sheet" ref={sheetRef} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
