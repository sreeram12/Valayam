import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { I18N } from '../src/i18n/dictionaries';
import { V2_I18N } from '../src/i18n/v2strings';

// Guards the raw-key leak: translate() falls back to returning the key
// itself when a string is missing, so any key used in a component but
// absent from the English dictionary shows up on screen as an internal
// code (this is how "paceDesc_balanced" reached the UI). Fail here
// instead of in front of a user.
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

describe('i18n completeness', () => {
  it('every translation key used in src exists in the English dictionary', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const srcDir = resolve(here, '../src');
    const en = I18N.en as Record<string, string>;
    const missing = new Set<string>();
    for (const file of sourceFiles(srcDir)) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/(?:\bt|translate\([^,]+,)\s*\(\s*'([A-Za-z0-9_]+)'/g)) {
        if (!(m[1]! in en)) missing.add(m[1]!);
      }
      for (const m of text.matchAll(/(?:\bt|translate\([^,]+,)\s*\(\s*"([A-Za-z0-9_]+)"/g)) {
        if (!(m[1]! in en)) missing.add(m[1]!);
      }
      // Dynamic keys: t(`paceDesc_${key}`) over the pace ids.
      for (const m of text.matchAll(/\bt\(\s*`([A-Za-z0-9_]+)_\$\{/g)) {
        for (const suffix of ['stops', 'balanced', 'moving']) {
          const key = `${m[1]}_${suffix}`;
          if (!(key in en)) missing.add(key);
        }
      }
      // Keys chosen by a ternary INSIDE the call: t(cond ? 'a' : 'b').
      // The direct-literal patterns above only see a literal immediately
      // after "t(", so a ternary argument hid real leaks from this guard:
      // 'tBalanced' (Settings hills buttons; the dictionary key is 'tBal')
      // and 'unitsSetMiles'/'unitsSetKm' (Settings units toast). Branch
      // literals are the ones immediately after ? or : in the argument;
      // comparison operands (cond === 'flat') follow === and are ignored.
      for (const call of text.matchAll(/\b(?:t|translate)\s*\(([^()]*)\)/g)) {
        const arg = call[1] ?? '';
        for (const m of arg.matchAll(/[?:]\s*'([A-Za-z0-9_]+)'/g)) {
          if (!(m[1]! in en)) missing.add(m[1]!);
        }
        for (const m of arg.matchAll(/[?:]\s*"([A-Za-z0-9_]+)"/g)) {
          if (!(m[1]! in en)) missing.add(m[1]!);
        }
      }
    }
    expect([...missing].sort()).toEqual([]);
  });

  it('every v2 screen string is translated in every language, with the same placeholders', () => {
    const en = V2_I18N.en;
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [lang, dict] of Object.entries(V2_I18N)) {
      expect(Object.keys(dict).sort(), lang).toEqual(Object.keys(en).sort());
      for (const key of Object.keys(en)) expect(placeholders(dict[key]!), `${lang}.${key}`).toEqual(placeholders(en[key]!));
    }
  });
});
