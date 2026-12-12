import { useRef, type PointerEvent as ReactPointerEvent } from 'react';

/** Drag further than this (px) and letting go docks or opens the sheet. */
const DRAG_THRESHOLD = 56;
/** Less movement than this counts as a tap, which toggles the sheet. */
const TAP_SLOP = 6;

/**
 * Phone bottom sheets: drag the handle down to dock the sheet and see the
 * map, up to open it again; a tap (or Enter/Space, since the handle is a
 * button) toggles. While dragging, the sheet follows the finger.
 */
export function useSheetDrag(collapsed: boolean, setCollapsed: (next: boolean) => void) {
  const drag = useRef<{ startY: number; dy: number; sheet: HTMLElement | null; moved: boolean } | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const sheet = event.currentTarget.closest<HTMLElement>('.v2-sheet, .sheet');
    drag.current = { startY: event.clientY, dy: 0, sheet, moved: false };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Best effort: without capture, a drag that leaves the handle still ends on pointerup.
    }
    if (sheet) sheet.style.transition = 'none';
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    current.dy = event.clientY - current.startY;
    if (Math.abs(current.dy) > TAP_SLOP) current.moved = true;
    // Open sheets follow the finger down; docked ones follow it up. Resist the other way.
    const follow = collapsed ? Math.min(0, current.dy) : Math.max(0, current.dy);
    if (current.sheet) current.sheet.style.transform = `translateY(${follow}px)`;
  };

  const finish = (event: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const current = drag.current;
    drag.current = null;
    if (!current) return;
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
    if (current.sheet) {
      current.sheet.style.transition = '';
      current.sheet.style.transform = '';
    }
    if (cancelled) return;
    if (!current.moved) {
      setCollapsed(!collapsed);
      return;
    }
    if (!collapsed && current.dy > DRAG_THRESHOLD) setCollapsed(true);
    else if (collapsed && current.dy < -DRAG_THRESHOLD) setCollapsed(false);
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => finish(event, false),
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => finish(event, true),
    // Pointer handling already toggled on tap; keyboard clicks have detail 0.
    onClick: (event: { detail: number }) => {
      if (event.detail === 0) setCollapsed(!collapsed);
    },
  };
}
