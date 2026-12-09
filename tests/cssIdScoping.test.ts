import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Regression guard: a bare `#id` selector inside a CSS Module is
// renamed by the module scoper and never matches the DOM id. That bug
// silently collapsed #map to zero height (the "map never renders"
// saga) and also broke #mapFallback, #pinPad, #pinMarker, #routeName
// and #globeLang. Every ID selector in a module must be wrapped in
// :global(...). Hex colours live in declarations, not selectors, so
// scanning selector text only is safe.
const componentsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'components');

function bareIdSelectors(css: string): string[] {
  const withoutGlobals = css.replace(/:global\([^)]*\)/g, '');
  const offenders: string[] = [];
  for (const chunk of withoutGlobals.split('{')) {
    const selector = chunk.slice(chunk.lastIndexOf('}') + 1).trim();
    if (!selector || selector.startsWith('@')) continue;
    for (const m of selector.matchAll(/#[a-zA-Z][\w-]*/g)) offenders.push(m[0]);
  }
  return offenders;
}

describe('CSS Modules ID scoping', () => {
  it('no bare #id selectors outside :global(...) in any component module', () => {
    const files = readdirSync(componentsDir).filter((f) => f.endsWith('.module.css'));
    const bad: string[] = [];
    for (const f of files) {
      for (const id of bareIdSelectors(readFileSync(join(componentsDir, f), 'utf8'))) {
        bad.push(`${f}: ${id}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
