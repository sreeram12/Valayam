import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/components/App';
import { FIND_DELAY_MS } from '../src/components/Results';
import { PlanProvider } from '../src/state/PlanContext';
import { STORAGE_KEYS } from '../src/state/storage';

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network disabled in tests')));
});

/**
 * Pick the layout explicitly. Never rely on the environment's own
 * matchMedia: jsdom 31 implements it with a 1024px window, which silently
 * switched this test from the phone layout to the desktop one.
 */
function useLayout(layout: 'phone' | 'desktop') {
  const desktop = layout === 'desktop';
  vi.stubGlobal('matchMedia', (query: string) =>
    ({
      matches: desktop && /min-width:\s*1024px/.test(query),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    }) as MediaQueryList,
  );
}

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
  // The map is code-split (React.lazy): let its chunk resolve and render.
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

/** Results shows a short "Finding loops" step before the cards. */
async function waitForLoops() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, FIND_DELAY_MS + 50));
  });
}

beforeEach(() => window.localStorage.clear());

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

describe('first launch', () => {
  it('shows Welcome once, then remembers it and opens on Plan', async () => {
    useLayout('phone');
    let container = await renderApp();
    expect(container.querySelector('#welcome')).not.toBeNull();
    expect(container.querySelector('#planSheet')).not.toBeNull(); // Plan is underneath, ready
    await click(container.querySelector('#welcomeGo'));
    expect(container.querySelector('#welcome')).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.welcomeSeen)).toBe('1');

    await act(async () => root?.unmount());
    document.body.innerHTML = '';
    container = await renderApp();
    expect(container.querySelector('#welcome')).toBeNull();
    expect(container.querySelector('#planSheet')).not.toBeNull();
  });
});

describe('App flow (jsdom)', () => {
  beforeEach(() => window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1'));

  it('phone: Plan shows the start pill, mode, interests, time and Find loops — no loop yet', async () => {
    useLayout('phone');
    const container = await renderApp();
    expect(container.querySelector('#startPill')).not.toBeNull();
    expect(container.querySelector('#map')).not.toBeNull();
    expect(container.querySelector('#weatherChip')).not.toBeNull();
    expect(container.querySelectorAll('#modeGrid .mode-btn').length).toBe(4);
    expect(container.querySelectorAll('#intChips .int-chip').length).toBe(6);
    expect(container.querySelectorAll('#timeChips .tchip').length).toBe(8);
    expect(container.querySelector('#genBtn')?.textContent).toContain('Find loops');
    expect(container.querySelector('#results')).toBeNull();
    expect(container.querySelector('#timeline')).toBeNull();
  });

  it('phone: Plan → Find loops → Results → Details → Start', async () => {
    useLayout('phone');
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    expect(container.querySelector('#findingCard')).not.toBeNull();
    await waitForLoops();
    const cards = container.querySelectorAll('.loop-card');
    expect(cards.length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('#resultsCount')?.textContent).toBe(`1 of ${cards.length} loops`);
    expect(cards[0]!.getAttribute('aria-current')).toBe('true');

    // Picking another card makes it the plan's loop.
    await click(cards[1]!.querySelector('.loop-name'));
    expect(container.querySelectorAll('.loop-card')[1]!.getAttribute('aria-current')).toBe('true');
    const secondName = container.querySelectorAll('.loop-card .loop-name')[1]!.textContent;

    await click(container.querySelectorAll('.loop-card .loop-details')[1]!);
    expect(container.querySelector('#detailsTitle')?.textContent).toBe(secondName);
    const timeline = container.querySelector('#timeline');
    expect(timeline?.querySelectorAll('.tl-stop').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('#gmapsLink')?.getAttribute('href')).toContain('google.com/maps/dir');

    await click(container.querySelector('#startRouteBtn'));
    expect(container.querySelector('#onRoutePanel')).not.toBeNull();
    expect(container.querySelector('#orNextBtn')).not.toBeNull();
    await click(container.querySelector('#orEnd'));
    expect(container.querySelector('#onRoutePanel')).toBeNull();
    expect(container.querySelector('#detailsTitle')).not.toBeNull();
  });

  it('Filters change the loop', async () => {
    useLayout('phone');
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await waitForLoops();
    const before = container.querySelector('.loop-card.on .loop-stops')?.textContent;
    await click(container.querySelector('#filtersBtn'));
    expect(container.querySelector('#filtersSheet')).not.toBeNull();
    await click(container.querySelector('#filtersSheet [data-int="history"]'));
    await click(container.querySelector('#filtersSheet [data-int="nature"]'));
    await click(container.querySelector('#filtersSheet [data-int="art"]'));
    expect(container.querySelector('#filtersSheet [data-int="history"]')?.getAttribute('aria-pressed')).toBe('true');
    await click(container.querySelector('#filtersSheet [data-pace="moving"]'));
    expect(container.querySelector('#filtersSheet [data-pace="moving"]')?.getAttribute('aria-pressed')).toBe('true');
    await click(container.querySelector('#filtersDone'));
    expect(container.querySelector('#filtersSheet')).toBeNull();
    const after = container.querySelector('.loop-card.on .loop-stops')?.textContent;
    expect(after).toBeTruthy();
    expect(after).not.toBe(before);
  });

  it('desktop: sidebar tabs switch between Plan, Loops and Details', async () => {
    useLayout('desktop');
    const container = await renderApp();
    const tab = (name: 'plan' | 'results' | 'details') => container.querySelector<HTMLButtonElement>(`[data-desk-tab="${name}"]`)!;
    expect(tab('plan').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('#deskScroll #planSheet')).not.toBeNull();

    await click(tab('results'));
    expect(tab('results').getAttribute('aria-pressed')).toBe('true');
    await waitForLoops();
    expect(container.querySelector('#deskScroll .loop-card')).not.toBeNull();

    await click(tab('details'));
    expect(container.querySelector('#deskScroll #timeline')).not.toBeNull();
    expect(container.querySelector('#planSheet')).toBeNull();
  });
});
