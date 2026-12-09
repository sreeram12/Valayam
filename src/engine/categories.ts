import { CATS, CITIES } from '../data/cities';
import type { CategoryFit, CategoryId, CityId, PlannedRoute } from '../types';

export function catCounts(cityKey: CityId): Record<CategoryId, number> {
  const counts = Object.fromEntries(Object.keys(CATS).map((key) => [key, 0])) as Record<CategoryId, number>;
  (CITIES[cityKey]?.pois ?? []).forEach((place) => {
    (place.cats || []).forEach((category) => {
      if (counts[category] != null) counts[category]++;
    });
  });
  return counts;
}

export function catFit(cityKey: CityId, catKey: CategoryId): CategoryFit {
  const count = catCounts(cityKey)[catKey] || 0;
  return { count, level: count >= 3 ? 'plenty' : count >= 1 ? 'limited' : 'none' };
}

export const FAR_HINTS: Partial<Record<CityId, Partial<Record<CategoryId, string>>>> = {
  vegas: { nature: 'Red Rock Canyon is ~25 km out' },
};

export function fillerCats(route: PlannedRoute, excludeCat: CategoryId): CategoryId[] {
  const counts: Partial<Record<CategoryId, number>> = {};
  const order = Object.keys(CATS) as CategoryId[];
  (route.stops || []).forEach((place) => {
    (place.cats || []).forEach((category) => {
      if (category !== excludeCat) counts[category] = (counts[category] || 0) + 1;
    });
  });
  return (Object.keys(counts) as CategoryId[])
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || order.indexOf(a) - order.indexOf(b))
    .slice(0, 2);
}
