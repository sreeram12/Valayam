import { useEffect, useRef } from 'react';
import { LANG_NATIVE, LOCALES } from '../i18n';
import { usePlan } from '../state/PlanContext';
import type { LocaleCode } from '../types';
import styles from './LanguageMenu.module.css';

void styles;

export default function LanguageMenu({
  open,
  anchor,
  onClose,
}: {
  open: boolean;
  anchor: DOMRect | null;
  onClose: () => void;
}) {
  const { state, setLanguage } = usePlan();
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if ((target as Element).closest?.('#langBtn')) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || !anchor) return null;
  const width = 218;
  const left = Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8));
  const top = anchor.bottom + 8;
  return (
    <div
      className={`lang-menu ${styles.modRoot}`}
      id="langMenu"
      role="menu"
      aria-label="Language"
      ref={menuRef}
      style={{ left, top }}
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          className="lang-option"
          role="menuitemradio"
          aria-checked={state.lang === code}
          data-lang={code}
          onClick={() => {
            setLanguage(code as LocaleCode);
            onClose();
          }}
        >
          <span className="lang-check" aria-hidden="true">
            {state.lang === code ? '✓' : ''}
          </span>
          <span className="lang-native">{LANG_NATIVE[code]}</span>
        </button>
      ))}
    </div>
  );
}
