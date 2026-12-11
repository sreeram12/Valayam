import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import App from '../src/components/App';
import { PlanProvider } from '../src/state/PlanContext';

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network disabled in tests')));
  if (!window.matchMedia) {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        onchange: null,
        dispatchEvent: () => false,
      }) as MediaQueryList;
  }
});

describe('App smoke render (jsdom)', () => {
  it('renders the planner shell, controls and itinerary', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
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
    await act(async () => {
      root.unmount();
    });
  });
});
