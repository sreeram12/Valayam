import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import App from '../src/components/App';
import { PlanProvider } from '../src/state/PlanContext';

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

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
});

describe('App smoke render (jsdom)', () => {
  it('phone: renders the planner shell, controls and itinerary', async () => {
    useLayout('phone');
    const container = await renderApp();
    expect(container.querySelector('#planSheet')).not.toBeNull();
    expect(container.querySelector('#map')).not.toBeNull();
    expect(container.querySelector('#timeline')).not.toBeNull();
    expect(container.querySelector('#routePill')).not.toBeNull();
    expect(container.querySelector('#weatherChip')).not.toBeNull();
    expect(container.textContent).toContain('Plan my loop');
    expect(container.querySelectorAll('#timeChips .tchip').length).toBe(8);
    expect(container.querySelectorAll('#modeGrid .mode-btn').length).toBe(4);
    const timelineText = container.querySelector('#timeline')?.textContent ?? '';
    expect(timelineText.length).toBeGreaterThan(20);
  });

  it('desktop: sidebar tabs switch between the plan and the stops', async () => {
    useLayout('desktop');
    const container = await renderApp();
    const tab = (name: 'plan' | 'stops') => container.querySelector<HTMLButtonElement>(`[data-desk-tab="${name}"]`)!;
    expect(tab('plan').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('#planSheet')).not.toBeNull();
    expect(container.querySelector('#timeline')).toBeNull();

    await act(async () => tab('stops').click());
    expect(tab('stops').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('#timeline')).not.toBeNull();
    expect(container.querySelector('#planSheet')).toBeNull();
  });
});
