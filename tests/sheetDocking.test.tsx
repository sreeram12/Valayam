import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/components/App';
import { FIND_DELAY_MS } from '../src/components/Results';
import { PlanProvider } from '../src/state/PlanContext';
import { STORAGE_KEYS } from '../src/state/storage';

/*
 * Phone bottom sheets must dock (drag the handle down to see the whole map)
 * and pop-up sheets must close when dragged down. The redesign once drew the
 * handles without wiring them, and no test noticed: these would have.
 */

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network disabled in tests')));
  // Phone layout, explicitly (jsdom's own matchMedia reports a 1024px window).
  vi.stubGlobal('matchMedia', (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    }) as MediaQueryList,
  );
});

let root: Root | null = null;

async function renderApp(): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(
      <PlanProvider>
        <App />
      </PlanProvider>,
    );
  });
  await act(async () => {
    await import('../src/components/MapView');
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return container;
}

async function click(element: Element | null) {
  expect(element).not.toBeNull();
  await act(async () => (element as HTMLElement).click());
}

function pointer(type: string, element: Element, clientY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  element.dispatchEvent(event);
}

/** Press on the handle, move by dy in a few steps, let go. */
async function drag(handle: Element | null, dy: number) {
  expect(handle).not.toBeNull();
  await act(async () => {
    pointer('pointerdown', handle!, 400);
    for (let step = 1; step <= 4; step++) pointer('pointermove', handle!, 400 + (dy * step) / 4);
    pointer('pointerup', handle!, 400 + dy);
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

describe('Plan sheet (phone)', () => {
  it('docks when the handle is dragged down, and opens when dragged up', async () => {
    const container = await renderApp();
    const sheet = () => container.querySelector('#planSheet')!;
    const handle = () => container.querySelector('#planSheet .v2-handle');
    expect(sheet().classList.contains('collapsed')).toBe(false);

    await drag(handle(), 160);
    expect(sheet().classList.contains('collapsed')).toBe(true);
    expect(handle()!.getAttribute('aria-expanded')).toBe('false');
    // Docked still leaves "Find loops" to tap.
    expect(container.querySelector('#genBtn')).not.toBeNull();

    await drag(handle(), -160);
    expect(sheet().classList.contains('collapsed')).toBe(false);
    expect(handle()!.getAttribute('aria-expanded')).toBe('true');
  });

  it('ignores short drags and drags the wrong way', async () => {
    const container = await renderApp();
    const sheet = () => container.querySelector('#planSheet')!;
    const handle = () => container.querySelector('#planSheet .v2-handle');
    await drag(handle(), 20); // too short
    expect(sheet().classList.contains('collapsed')).toBe(false);
    await drag(handle(), -200); // already open
    expect(sheet().classList.contains('collapsed')).toBe(false);
  });

  it('toggles on a tap and from the keyboard', async () => {
    const container = await renderApp();
    const sheet = () => container.querySelector('#planSheet')!;
    const handle = () => container.querySelector('#planSheet .v2-handle');
    await drag(handle(), 0); // a tap
    expect(sheet().classList.contains('collapsed')).toBe(true);
    await click(handle()); // keyboard Enter/Space fires a click with no pointer
    expect(sheet().classList.contains('collapsed')).toBe(false);
    expect(handle()!.tagName).toBe('BUTTON');
  });
});

describe('Details sheet (phone)', () => {
  it('docks when dragged down and opens when dragged up', async () => {
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, FIND_DELAY_MS + 50));
    });
    await click(container.querySelector('.loop-card .loop-details'));
    const sheet = () => container.querySelector('#detailsSheet')!;
    const handle = () => container.querySelector('#detailsSheet .v2-handle');
    await drag(handle(), 200);
    expect(sheet().classList.contains('collapsed')).toBe(true);
    await drag(handle(), -200);
    expect(sheet().classList.contains('collapsed')).toBe(false);
  });
});

describe('pop-up sheets close when dragged down (phone)', () => {
  it('Settings', async () => {
    const container = await renderApp();
    await click(container.querySelector('#gearBtn'));
    expect(container.querySelector('#settingsSheet')).not.toBeNull();
    await drag(container.querySelector('#settingsSheet .v2-handle'), 30);
    expect(container.querySelector('#settingsSheet')).not.toBeNull(); // a nudge doesn't close it
    await drag(container.querySelector('#settingsSheet .v2-handle'), 220);
    expect(container.querySelector('#settingsSheet')).toBeNull();
  });

  it('Start picker', async () => {
    const container = await renderApp();
    await click(container.querySelector('#startPill'));
    expect(container.querySelector('#startPicker')).not.toBeNull();
    await drag(container.querySelector('#startPicker .v2-handle'), 220);
    expect(container.querySelector('#startPicker')).toBeNull();
  });

  it('Filters', async () => {
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, FIND_DELAY_MS + 50));
    });
    await click(container.querySelector('#filtersBtn'));
    expect(container.querySelector('#filtersSheet')).not.toBeNull();
    await drag(container.querySelector('#filtersSheet .v2-handle'), 220);
    expect(container.querySelector('#filtersSheet')).toBeNull();
  });
});

describe('no decorative handles', () => {
  it('every sheet handle on every phone screen is wired up', async () => {
    const container = await renderApp();
    const seen: string[] = [];
    const check = () =>
      container.querySelectorAll('.v2-handle').forEach((handle) => {
        seen.push(handle.closest('[id]')?.id ?? '?');
        // Wired handles carry the grab class (set only by useSheetDrag users).
        expect(handle.matches('.sheet-grab, .details-handle'), `handle in #${handle.closest('[id]')?.id}`).toBe(true);
      });
    check(); // Plan
    await click(container.querySelector('#gearBtn'));
    check(); // Settings
    await drag(container.querySelector('#settingsSheet .v2-handle'), 220);
    await click(container.querySelector('#startPill'));
    check(); // Start picker
    expect(seen.length).toBeGreaterThanOrEqual(3);
  });
});
