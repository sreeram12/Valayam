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
    expect(container.querySelector('#gmapsLink')?.textContent).toBe('Google Maps'); // a visible label, not just an icon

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

describe('shortcuts', () => {
  it('desktop: the logo goes home to Plan, and Esc steps back a screen', async () => {
    useLayout('desktop');
    const container = await renderApp();
    const tab = (name: 'plan' | 'results' | 'details') => container.querySelector<HTMLButtonElement>(`[data-desk-tab="${name}"]`)!;
    await click(tab('details'));
    await waitForLoops();
    expect(container.querySelector('#deskScroll #timeline')).not.toBeNull();

    await click(container.querySelector('#homeBtn'));
    expect(tab('plan').getAttribute('aria-pressed')).toBe('true');

    await click(tab('details'));
    const esc = () => act(async () => void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    await esc();
    expect(tab('results').getAttribute('aria-pressed')).toBe('true');
    await esc();
    expect(tab('plan').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('loop cards and details', () => {
  it('each loop card shows how hilly it is, the climb and the steepest stretch', async () => {
    useLayout('phone');
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await waitForLoops();
    const cards = container.querySelectorAll('.loop-card');
    expect(cards.length).toBeGreaterThanOrEqual(2);
    cards.forEach((card) => {
      const climb = card.querySelector('.loop-climb');
      expect(climb).not.toBeNull();
      expect(climb!.querySelector('.hill-tag')?.textContent).toMatch(/Flat|Gentle hills|Hilly|Steep/);
      expect(climb!.textContent).toMatch(/\d+ (ft|m)/);
      // Offline in tests: no street heights, so the estimate shows, marked as one.
      expect(climb!.classList.contains('approx')).toBe(true);
      expect(climb!.textContent).toMatch(/≈ \d+ (ft|m).*steepest ≈ (<1|\d+)%/);
      expect(climb!.getAttribute('aria-label')).toMatch(/About .+ climb, steepest stretch about/);
    });
  });

  it('"More about this loop" is a few plain facts, without data-source jargon', async () => {
    useLayout('phone');
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await waitForLoops();
    await click(container.querySelector('.loop-card .loop-details'));
    const facts = container.querySelector('.details-more .loop-facts');
    expect(facts).not.toBeNull();
    const labels = [...facts!.querySelectorAll('dt')].map((dt) => dt.textContent);
    expect(labels).toEqual(['Hills', 'Time', 'Weather']);
    const text = container.querySelector('.details-more')!.textContent!;
    for (const jargon of ['— live', 'Open-Meteo', 'FOSSGIS', 'OSRM', 'Modelled', 'penalty', 'Routing:', 'pts.']) expect(text).not.toContain(jargon);
  });

  it('asks once whether the loop was useful, and remembers the answer', async () => {
    useLayout('phone');
    window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    const container = await renderApp();
    await click(container.querySelector('#genBtn'));
    await waitForLoops();
    await click(container.querySelector('.loop-card .loop-details'));
    expect(container.querySelector('.loop-feedback-ask')?.textContent).toBe('Was this loop useful?');
    await click(container.querySelector('#feedbackYes'));
    expect(container.querySelector('.loop-feedback-thanks')?.textContent).toMatch(/Thanks/);
    expect(window.localStorage.getItem(STORAGE_KEYS.loopFeedback)).toBe('up');
    await click(container.querySelector('#detailsBack'));
    await waitForLoops();
    await click(container.querySelector('.loop-card .loop-details'));
    expect(container.querySelector('.loop-feedback')).toBeNull();
  });

  it('a missing interest is explained by this loop, never as the city lacking it', async () => {
    useLayout('phone');
    window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    const container = await renderApp();
    // Only Architecture, in the shortest time: it may not fit.
    await click(container.querySelector('#planSheet [data-int="architecture"]'));
    await click(container.querySelector('#planSheet [data-int="nature"]'));
    await click(container.querySelector('#planSheet [data-int="art"]'));
    await click([...container.querySelectorAll('#timeChips button')].find((b) => b.textContent === '45 min') ?? null);
    await click(container.querySelector('#genBtn'));
    await waitForLoops();
    await click(container.querySelector('.loop-card .loop-details'));
    const note = container.querySelector('#interestCaveat')?.textContent ?? '';
    expect(note).not.toMatch(/limited in|There's no .* in San Francisco/);
    if (note) expect(note).toMatch(/this loop/);
  });
});

describe('settings', () => {
  it('has no Premium / upgrade offer: everything is free', async () => {
    useLayout('phone');
    window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    const container = await renderApp();
    await click(container.querySelector('#gearBtn'));
    const sheet = container.querySelector('#settingsSheet')!;
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).not.toMatch(/Premium|see plans|\$\d/);
    expect(container.querySelector('#premiumRow, #upgradeSheet')).toBeNull();
  });
});

describe('add my own starting point', () => {
  it('opens from Settings with its street map sized to show (not 0px tall)', async () => {
    useLayout('phone');
    window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    const container = await renderApp();
    await click(container.querySelector('#gearBtn'));
    await click([...container.querySelectorAll('#settingsSheet button')].find((b) => /Add my own starting point/.test(b.textContent ?? '')) ?? null);
    expect(container.querySelector('#settingsSheet')).toBeNull();
    expect(container.querySelector('#addStartSheet')).not.toBeNull();
    expect(container.querySelector('#psSaveBtn')).not.toBeNull();
    // MapLibre's CSS sets .maplibregl-map{position:relative}; the pin map
    // must size itself explicitly or it collapses to nothing.
    const css = (await import('node:fs')).readFileSync('src/components/PersonalStarts.module.css', 'utf8');
    expect(css).toMatch(/:global\(\.pin-map\)\{[^}]*height:100%/);
  });
});

describe('real heights for planning', () => {
  it('looks up place heights once per city, saves them, and reuses them next visit', async () => {
    useLayout('phone');
    window.localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    const { resetFetchedPlaces } = await import('../src/state/useRealElevation');
    const { resetRealElevations } = await import('../src/engine/realElevation');
    resetFetchedPlaces();
    resetRealElevations();
    const { setTileLoader } = await import('../src/engine/terrain');
    const asked: string[] = [];
    // Every pixel of every tile: 42 m (Terrarium: 42 + 32768 = 128·256 + 42).
    const flat42 = new Uint8ClampedArray(256 * 256 * 4).map((_, i) => [128, 42, 0, 255][i % 4]!);
    setTileLoader(async (z, x, y) => {
      asked.push(`${z}/${x}/${y}`);
      return flat42;
    });
    try {
      await renderApp();
      await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(asked.length).toBeGreaterThan(0);
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.placeHeights) ?? '{}') as Record<string, number>;
      expect(Object.keys(saved).length).toBeGreaterThan(10);
      expect(Object.values(saved).every((elev) => elev === 42)).toBe(true);

      // Next visit (fresh session): saved heights are used, nothing is asked.
      await act(async () => root?.unmount());
      document.body.innerHTML = '';
      resetFetchedPlaces();
      resetRealElevations();
      asked.length = 0;
      await renderApp();
      await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(asked).toEqual([]);
    } finally {
      setTileLoader();
    }
  });
});
