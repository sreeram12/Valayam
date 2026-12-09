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
  if (/e-bike|ebike|electric bike/.test(text)) mode = 'ebike';
  else if (/scooter/.test(text)) mode = 'scooter';
  else if (/walk|walking|on foot|stroll/.test(text)) mode = 'walk';
  else if (/bike|cycling|cycle|ride/.test(text)) mode = 'bike';
  if (mode) {
    updates.mode = mode;
    descriptors.push({ kind: 'mode', mode });
  }

  const synonyms: Record<CategoryId, RegExp> = {
    nature: /nature|park|quiet|garden|green|river|waterfront|trees/,
    art: /art|gallery|galleries|museum/,
    history: /history|historic|old town|heritage/,
    food: /food|cafe|café|coffee|eat|restaurant|bakery|market/,
    architecture: /architecture|building|landmark/,
    views: /view|scenic|sunset|photo|lookout/,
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
  else if (/\bfree\b|no tickets|cheap|don'?t want to spend|no spending|no paid/.test(text)) paid = 'free';
  else if (/museum/.test(text)) paid = 'paid';
  if (paid) {
    updates.paidPref = paid;
    descriptors.push({ kind: 'paid', paidPref: paid });
  }

  let topo: TopoPreference | null = null;
  if (/not too hilly|flat|no hills|avoid hills/.test(text)) topo = 'flat';
  else if (/hilly|hills are fine|hills fine/.test(text)) topo = 'hills';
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
