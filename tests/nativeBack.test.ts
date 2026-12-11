import { describe, expect, it } from 'vitest';
import { backActionFor } from '../src/native/useBackButton';

const plan = (over: Partial<Parameters<typeof backActionFor>[0]> = {}) => ({
  screen: 'plan' as const,
  welcomeSeen: true,
  onRoute: { active: false, idx: 0, undo: null, reason: null },
  ...over,
});

describe('Android back button', () => {
  it('closes an open dialog or menu before anything else', () => {
    expect(backActionFor(plan({ screen: 'details' }), true)).toBe('close-overlay');
  });

  it('steps back from Details to the loop suggestions', () => {
    expect(backActionFor(plan({ screen: 'details' }), false)).toBe('show-results');
  });

  it('steps back from the loop suggestions to the plan', () => {
    expect(backActionFor(plan({ screen: 'results' }), false)).toBe('show-plan');
  });

  it('leaves the app from the plan screen', () => {
    expect(backActionFor(plan(), false)).toBe('leave-app');
  });

  it('leaves the app from the first-launch Welcome', () => {
    expect(backActionFor(plan({ welcomeSeen: false, screen: 'results' }), false)).toBe('leave-app');
  });

  it('never ends a loop by accident: it leaves the app and keeps the loop', () => {
    const onRoute = { active: true, idx: 1, undo: null, reason: null };
    expect(backActionFor(plan({ screen: 'details', onRoute }), false)).toBe('leave-app');
  });
});
