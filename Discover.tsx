import React, {useState} from 'react';
import {useData} from './DataContext';
import {Pill, SelectField, cardCls, secondaryBtn} from './ui';
import {CATEGORIES, money, type Rec, type Trip} from '../utils';

const LABEL: Record<string, string> = {Food: 'Where to eat', Spot: 'Things to do', Stay: 'Where to stay', Transport: 'Getting around'};

function RecCard({rec, trip, added}: {rec: Rec; trip: Trip; added: boolean}) {
  const {createItem, reload, mutating} = useData();
  const [day, setDay] = useState('1');
  const [done, setDone] = useState(false);
  const add = async () => {
    const who = localStorage.getItem('roamie.name') || 'Traveler';
    const time = rec.category === 'Food' ? 'Afternoon' : 'Morning';
    const ok = await createItem({Title: rec.name, Trip: [trip.id], Day: parseInt(day, 10), 'Time of day': time, Category: rec.category, Notes: rec.desc, Cost: rec.cost * (rec.category === 'Stay' ? Math.max(1, trip.days) : Math.max(1, trip.count)), 'Added by': who});
    if (ok) { await reload(); setDone(true); }
  };
  const inPlan = added || done;
  return (
    <li className={cardCls}>
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-2xl font-semibold leading-snug">{rec.name}</h3>
        <p className="shrink-0 text-xl font-semibold tabular-nums">{money(rec.cost)}</p>
      </div>
      <p className="mt-2 max-w-prose text-lg leading-relaxed">{rec.desc}</p>
      {rec.getting && <p className="mt-2 max-w-prose text-lg leading-relaxed text-foregroundMuted">{rec.getting}</p>}
      <div className="mt-3 flex flex-wrap gap-2">{rec.vibes.map((v) => <Pill key={v}>{v}</Pill>)}</div>
      <div className="mt-5 flex items-center gap-3">
        {inPlan ? (
          <p className="text-lg font-semibold text-foregroundMuted">Already in your itinerary</p>
        ) : (
          <>
            <div className="w-40"><SelectField hideLabel label={`Day for ${rec.name}`} value={day} onChange={setDay} options={Array.from({length: Math.max(1, trip.days)}, (_, i) => ({value: String(i + 1), label: `Day ${i + 1}`}))} /></div>
            <button className={secondaryBtn} onClick={add} disabled={mutating}>Add to day</button>
          </>
        )}
      </div>
    </li>
  );
}

export function Discover({trip}: {trip: Trip}) {
  const {recs, items} = useData();
  const mine = items.filter((i) => i.tripIds.includes(trip.id)).map((i) => i.title);
  const pool = recs.filter((r) => r.area.toLowerCase() === trip.area.toLowerCase() && (!trip.season || r.seasons.includes(trip.season)));
  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="font-display text-4xl font-semibold leading-tight">Ideas for {trip.area}</h1>
        <p className="mt-2 text-xl text-foregroundMuted">Picks that suit {trip.season.toLowerCase()} travel. Add any of them to your plan.</p>
      </header>
      {pool.length === 0 && <p className="rounded bg-surfaceAlt p-6 text-lg text-foregroundMuted">Roamie has no local picks for {trip.area} in {trip.season.toLowerCase()} yet. Add your own stops from the Itinerary tab.</p>}
      {CATEGORIES.map((c) => {
        const list = pool.filter((r) => r.category === c).sort((a, b) => b.vibes.filter((v) => trip.personality.includes(v === 'Relaxed' ? 'Slow' : v)).length - a.vibes.length);
        if (!list.length) return null;
        return (
          <section key={c} aria-labelledby={`cat-${c}`}>
            <h2 id={`cat-${c}`} className="mb-4 font-display text-3xl font-semibold">{LABEL[c]}</h2>
            <ul className="flex flex-col gap-4">{list.map((r) => <RecCard key={r.id} rec={r} trip={trip} added={mine.includes(r.name)} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}
