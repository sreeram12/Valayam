import { CAT_I18N, I18N, MODE_I18N, PACE_I18N } from './dictionaries';
import type { CategoryId, LocaleCode, ModeId, PaceId } from '../types';

export const LOCALES: LocaleCode[] = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'zh'];

export const LANG_NATIVE: Record<LocaleCode, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ja: '日本語',
  zh: '中文',
};

export function translate(lang: LocaleCode, key: string): string {
  const dictionary = I18N[lang] ?? I18N.en;
  return dictionary[key] ?? I18N.en[key] ?? key;
}

export function categoryLabel(lang: LocaleCode, key: CategoryId): string {
  const dictionary = CAT_I18N[lang] ?? CAT_I18N.en;
  return dictionary[key] ?? CAT_I18N.en[key] ?? key;
}

export function modeLabel(lang: LocaleCode, key: ModeId): string {
  const dictionary = MODE_I18N[lang] ?? MODE_I18N.en;
  return dictionary[key] ?? MODE_I18N.en[key] ?? key;
}

export function paceLabel(lang: LocaleCode, key: PaceId): string {
  const dictionary = PACE_I18N[lang] ?? PACE_I18N.en;
  return (dictionary[key] ?? PACE_I18N.en[key])[0];
}

export function paceShortLabel(lang: LocaleCode, key: PaceId): string {
  const dictionary = PACE_I18N[lang] ?? PACE_I18N.en;
  return (dictionary[key] ?? PACE_I18N.en[key])[1];
}

export { CAT_I18N, I18N, MODE_I18N, PACE_I18N };

/** Fill `{name}` placeholders in a translated string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
