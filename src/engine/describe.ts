import { CATS } from '../data/cities';
import type { CategoryId, ModeId, PaceId, PaidPreference, PlanState, TopoPreference } from '../types';

export type DescribeKind = 'time' | 'mode' | 'interests' | 'pace' | 'paid' | 'topo';

export interface DescribeDescriptor {
  kind: DescribeKind;
  minutes?: number;
  mode?: ModeId;
  interests?: CategoryId[];
  pace?: PaceId;
  paidPref?: PaidPreference;
  topo?: TopoPreference;
}

export interface DescribeParseResult {
  updates: Partial<PlanState>;
  descriptors: DescribeDescriptor[];
  pendingCapNote: string;
  heard: boolean;
}

export function parseDescribeText(rawValue: string): DescribeParseResult {
  const text = ` ${rawValue.toLowerCase()} `;
  const updates: Partial<PlanState> = {};
  const descriptors: DescribeDescriptor[] = [];
  let minutes: number | null = null;
  let overCap = false;

  let match = text.match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b/);
  if (match) minutes = Math.round(parseFloat(match[1]!) * 60);
  else {
    match = text.match(/(\d+)\s*(min|mins|minute|minutes)\b/);
    if (match) minutes = parseInt(match[1]!, 10);
    else if (/half (an )?hour/.test(text)) minutes = 30;
    else if (/\b(an|one) hour\b/.test(text)) minutes = 60;
  }
  if (minutes == null) {
    if (/half (a )?day/.test(text)) minutes = 360;
    else if (/all afternoon/.test(text)) minutes = 300;
    else if (/all day|full day|whole day/.test(text)) {
      minutes = 360;
      overCap = true;
    }
  }
  if (minutes != null && minutes > 360) {
    minutes = 360;
    overCap = true;
  }
  if (minutes) {
    minutes = Math.max(30, Math.min(360, minutes));
    updates.minutes = minutes;
    updates.extra = 0;
    descriptors.push({ kind: 'time', minutes });
  }

  let mode: ModeId | null = null;
  if (/\be-?bikes?\b|\belectric bikes?\b/.test(text)) mode = 'ebike';
  else if (/\bscooters?\b/.test(text)) mode = 'scooter';
  else if (/\b(walk|walks|walking|on foot|stroll|strolling)\b/.test(text)) mode = 'walk';
  else if (/\b(bikes?|biking|cycling|cycle|ride|riding)\b/.test(text)) mode = 'bike';
  if (mode) {
    updates.mode = mode;
    descriptors.push({ kind: 'mode', mode });
  }

  const synonyms: Record<CategoryId, RegExp> = {
    nature: /\b(nature|parks?|quiet|gardens?|green|rivers?|riverside|waterfront|trees)\b/,
    art: /\b(arts?|artsy|gallery|galleries|museums?)\b/,
    history: /\b(history|historic|historical|old town|heritage)\b/,
    food: /\b(food|foodie|caf[eé]s?|coffee|eat|eating|restaurants?|bakery|bakeries|markets?)(?![a-z])/,
    architecture: /\b(architecture|buildings?|landmarks?)\b/,
    views: /\b(views?|scenic|sunsets?|photos?|photography|lookouts?)\b/,
  };
  const parsedInterests = (Object.keys(synonyms) as CategoryId[]).filter((key) => synonyms[key].test(text));
  if (parsedInterests.length) {
    const interests = (Object.keys(CATS) as CategoryId[]).filter((key) => parsedInterests.indexOf(key) >= 0);
    updates.interests = interests;
    descriptors.push({ kind: 'interests', interests });
  }

  let pace: PaceId | null = null;
  if (/keep moving|don't stop|no stops|mostly moving/.test(text)) pace = 'moving';
  else if (/stop a lot|lots of stops|stop and explore/.test(text)) pace = 'stops';
  else if (/balanced/.test(text)) pace = 'balanced';
  if (pace) {
    updates.pace = pace;
    descriptors.push({ kind: 'pace', pace });
  }

  let paid: PaidPreference | null = null;
  if (/happy to pay|paid is fine|paid ok|tickets are fine|willing to pay/.test(text)) paid = 'paid';
  else if (/\bfree\b|no tickets|\bcheap\b|don'?t want to spend|no spending|no paid/.test(text)) paid = 'free';
  else if (/\bmuseums?\b/.test(text)) paid = 'paid';
  if (paid) {
    updates.paidPref = paid;
    descriptors.push({ kind: 'paid', paidPref: paid });
  }

  let topo: TopoPreference | null = null;
  if (/not too hilly|\bflat\b|no hills|avoid hills/.test(text)) topo = 'flat';
  else if (/\bhilly\b|hills are fine|hills fine/.test(text)) topo = 'hills';
  if (topo) {
    updates.topo = topo;
    descriptors.push({ kind: 'topo', topo });
  }

  return {
    updates,
    descriptors,
    pendingCapNote: overCap ? 'Loops max out at 6 hours — set to 6h.' : '',
    heard: descriptors.length > 0,
  };
}
