export const TIME_ORDER = ['Morning', 'Afternoon', 'Evening'];
export const CATEGORIES = ['Food', 'Spot', 'Stay', 'Transport'];
export const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
export const VIBES = ['Relaxed', 'Adventurous', 'Cultural', 'Foodie', 'Nature', 'Nightlife'];
export const SPLIT_METHODS = ['Evenly', 'By person', 'By percentage'];

export const money = (n: number) => '$' + Math.round(n || 0).toLocaleString('en-US');
export const money2 = (n: number) =>
  '$' + (n || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});

export function makeCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export type Rec = {
  id: string; name: string; area: string; seasons: string[]; category: string;
  vibes: string[]; cost: number; desc: string; getting: string;
};
export type Trip = {
  id: string; rec: any; name: string; code: string; area: string; season: string; days: number;
  count: number; min: number; max: number; split: string; personality: string; getThere: string; status: string;
};
export type Traveler = {id: string; rec: any; name: string; contact: string; role: string; tripIds: string[]};
export type Item = {
  id: string; rec: any; title: string; tripIds: string[]; day: number; time: string; category: string;
  notes: string; cost: number; addedBy: string;
};
export type Expense = {
  id: string; rec: any; description: string; amount: number; tripIds: string[]; paidBy: string[]; splitAmong: string[];
};

const PERSONALITY: Record<string, string> = {
  Relaxed: 'Slow Wanderer', Adventurous: 'Trailblazer', Cultural: 'Story Seeker',
  Foodie: 'Flavor Chaser', Nature: 'Open-Air Explorer', Nightlife: 'Night Owl',
};
export function personalityFor(vibes: string[]): string {
  if (!vibes.length) return 'Easygoing Explorer';
  return vibes.map((v) => PERSONALITY[v] || v).join(' & ');
}

function multiplier(r: Rec, travelers: number, days: number): number {
  const d = r.desc.toLowerCase();
  if (r.category === 'Stay') {
    const nights = Math.max(1, days);
    return d.includes('each traveler') ? nights * travelers : nights;
  }
  if (d.includes('per canoe') || d.includes('whole cabin')) return 1;
  return travelers;
}

export type Draft = {title: string; day: number; time: string; category: string; notes: string; cost: number};

export function generateItinerary(opts: {
  recs: Rec[]; area: string; season: string; days: number; travelers: number; budgetMax: number; vibes: string[];
}): {items: Draft[]; getThere: string} {
  const {recs, area, season, days, travelers, budgetMax, vibes} = opts;
  const pool = recs.filter(
    (r) => r.area.toLowerCase() === area.toLowerCase() && (!season || r.seasons.includes(season))
  );
  if (!pool.length) return {items: [], getThere: ''};
  const perPersonPerDay = budgetMax > 0 ? budgetMax / Math.max(1, travelers) / Math.max(1, days) : 100;
  const score = (r: Rec) => {
    let s = r.vibes.filter((v) => vibes.includes(v)).length * 3;
    if (r.cost <= perPersonPerDay * 0.4) s += 1;
    if (r.category !== 'Stay' && r.cost > perPersonPerDay * 0.8) s -= 2;
    return s;
  };
  const byCat = (c: string) => pool.filter((r) => r.category === c).sort((a, b) => score(b) - score(a));
  const spots = byCat('Spot');
  const foods = byCat('Food');
  const stay = byCat('Stay')[0];
  const transport = byCat('Transport')[0];
  const items: Draft[] = [];
  const add = (r: Rec, day: number, time: string, notes?: string) =>
    items.push({
      title: r.name, day, time, category: r.category,
      notes: notes ?? r.desc, cost: r.cost * multiplier(r, travelers, days),
    });
  if (stay) add(stay, 1, 'Morning', stay.desc + ' ' + stay.getting);
  if (transport) add(transport, 1, 'Morning', transport.desc + ' ' + transport.getting);
  let si = 0;
  let fi = 0;
  for (let d = 1; d <= days; d++) {
    if (spots[si]) add(spots[si++], d, 'Morning');
    if (foods[fi]) add(foods[fi++], d, 'Afternoon');
    const eveningSpot = spots[si];
    const eveningFood = foods[fi];
    if (d % 2 === 0 && eveningFood) add(foods[fi++], d, 'Evening');
    else if (eveningSpot) add(spots[si++], d, 'Evening');
    else if (eveningFood) add(foods[fi++], d, 'Evening');
  }
  const lines: string[] = [];
  if (transport) lines.push(`${transport.name}: ${transport.getting}`);
  if (stay) lines.push(`${stay.name}: ${stay.getting}`);
  return {items, getThere: lines.join('\n')};
}

export function sortItems(items: Item[]): Item[] {
  return [...items].sort(
    (a, b) => a.day - b.day || TIME_ORDER.indexOf(a.time) - TIME_ORDER.indexOf(b.time)
  );
}

export function tripSummary(trip: Trip, items: Item[], travelers: Traveler[]): string {
  const lines = [`${trip.name} (${trip.area}, ${trip.season}, ${trip.days} days)`];
  lines.push(`Travelers: ${travelers.map((t) => t.name).join(', ') || 'none yet'}`);
  lines.push(`Budget: ${money(trip.min)} to ${money(trip.max)}`);
  lines.push(`Join in Roamie with code ${trip.code}`);
  lines.push('');
  const sorted = sortItems(items);
  for (let d = 1; d <= Math.max(trip.days, ...sorted.map((i) => i.day), 1); d++) {
    const day = sorted.filter((i) => i.day === d);
    if (!day.length) continue;
    lines.push(`Day ${d}`);
    day.forEach((i) => lines.push(`  ${i.time}: ${i.title} (${i.category}, ${money(i.cost)})`));
  }
  if (trip.getThere) {
    lines.push('', 'How to get there', trip.getThere);
  }
  return lines.join('\n');
}

export function computeBalances(
  travelers: Traveler[], expenses: Expense[], method: string, pct: Record<string, number>
) {
  const paid: Record<string, number> = {};
  const owed: Record<string, number> = {};
  travelers.forEach((t) => { paid[t.id] = 0; owed[t.id] = 0; });
  const ids = travelers.map((t) => t.id);
  for (const e of expenses) {
    const payer = e.paidBy[0];
    if (payer && payer in paid) paid[payer] += e.amount;
    let weights: Record<string, number> = {};
    if (method === 'By person') {
      const chosen = e.splitAmong.filter((id) => ids.includes(id));
      (chosen.length ? chosen : ids).forEach((id) => (weights[id] = 1));
    } else if (method === 'By percentage') {
      ids.forEach((id) => (weights[id] = pct[id] ?? 0));
      if (!Object.values(weights).some((w) => w > 0)) ids.forEach((id) => (weights[id] = 1));
    } else {
      ids.forEach((id) => (weights[id] = 1));
    }
    const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
    for (const id of Object.keys(weights)) owed[id] += (e.amount * weights[id]) / total;
  }
  const rows = travelers.map((t) => ({
    id: t.id, name: t.name, paid: paid[t.id], share: owed[t.id], net: paid[t.id] - owed[t.id],
  }));
  const debtors = rows.filter((r) => r.net < -0.005).map((r) => ({...r, amt: -r.net}));
  const creditors = rows.filter((r) => r.net > 0.005).map((r) => ({...r, amt: r.net}));
  const settlements: {from: string; to: string; amount: number}[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    settlements.push({from: debtors[i].name, to: creditors[j].name, amount: pay});
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt < 0.005) i++;
    if (creditors[j].amt < 0.005) j++;
  }
  return {rows, settlements};
}

export function copyText(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

export function vibesFromPersonality(p: string): string[] {
  const map: Record<string, string> = {
    'Slow Wanderer': 'Relaxed', 'Trailblazer': 'Adventurous', 'Story Seeker': 'Cultural',
    'Flavor Chaser': 'Foodie', 'Open-Air Explorer': 'Nature', 'Night Owl': 'Nightlife',
  };
  return Object.keys(map).filter((k) => p.includes(k)).map((k) => map[k]);
}

export function suggestForDay(opts: {recs: Rec[]; trip: Trip; usedTitles: string[]; dayItems: Item[]}): (Rec & {time: string})[] {
  const {recs, trip, usedTitles, dayItems} = opts;
  const vibes = vibesFromPersonality(trip.personality);
  const pool = recs.filter(
    (r) => r.area.toLowerCase() === trip.area.toLowerCase() && (!trip.season || r.seasons.includes(trip.season)) &&
      !usedTitles.includes(r.name) && (r.category === 'Spot' || r.category === 'Food')
  );
  const rank = (r: Rec) => r.vibes.filter((v) => vibes.includes(v)).length;
  const sorted = (c: string) => pool.filter((r) => r.category === c).sort((a, b) => rank(b) - rank(a));
  const spots = sorted('Spot');
  const foods = sorted('Food');
  const taken = dayItems.map((i) => i.time);
  const out: (Rec & {time: string})[] = [];
  if (!taken.includes('Morning') && spots[0]) out.push({...spots[0], time: 'Morning'});
  if (!taken.includes('Afternoon') && foods[0]) out.push({...foods[0], time: 'Afternoon'});
  if (!taken.includes('Evening')) {
    const e = spots[1] || foods[1];
    if (e) out.push({...e, time: 'Evening'});
  }
  return out;
}
