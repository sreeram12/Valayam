import { beforeEach, describe, expect, it, vi } from 'vitest';

const inject = vi.fn();
const pageview = vi.fn();
vi.mock('@vercel/analytics', () => ({ inject, pageview }));

async function freshUsage() {
  vi.resetModules();
  return import('../src/state/usage');
}

describe('anonymous usage counts', () => {
  beforeEach(() => {
    inject.mockClear();
    pageview.mockClear();
  });

  it('stays off in development, tests and the Android app (localhost)', async () => {
    const usage = await freshUsage();
    usage.initUsage({ protocol: 'http:', hostname: 'localhost' });
    usage.initUsage({ protocol: 'https:', hostname: 'localhost' }); // Capacitor's WebView
    usage.trackUsage('find-loops');
    expect(inject).not.toHaveBeenCalled();
    expect(pageview).not.toHaveBeenCalled();
  });

  it('on the website, counts each action as a view of /event/<name>', async () => {
    const usage = await freshUsage();
    usage.initUsage({ protocol: 'https:', hostname: 'valayam.vercel.app' });
    expect(inject).toHaveBeenCalledTimes(1);
    usage.trackUsage('find-loops');
    usage.trackUsage('find-loops');
    expect(pageview).toHaveBeenCalledTimes(2);
    expect(pageview).toHaveBeenLastCalledWith({ route: '/event/find-loops', path: '/event/find-loops' });
  });

  it('counts "once" actions (city, mode) only once per visit', async () => {
    const usage = await freshUsage();
    usage.initUsage({ protocol: 'https:', hostname: 'valayam.vercel.app' });
    usage.trackUsage('city/sf', true);
    usage.trackUsage('city/sf', true);
    usage.trackUsage('city/nyc', true);
    expect(pageview.mock.calls.map((call) => call[0].path)).toEqual(['/event/city/sf', '/event/city/nyc']);
  });

  it('never breaks the app if the counter throws', async () => {
    const usage = await freshUsage();
    usage.initUsage({ protocol: 'https:', hostname: 'valayam.vercel.app' });
    pageview.mockImplementationOnce(() => {
      throw new Error('blocked by an ad blocker');
    });
    expect(() => usage.trackUsage('start-loop')).not.toThrow();
  });
});
