import React, {useState} from 'react';
import {useData} from './DataContext';
import {Agg, Field, Pill, SelectField, Sheet, Val, cardCls, inputCls, primaryBtn, secondaryBtn} from './ui';
import {CATEGORIES, TIME_ORDER, copyText, money, sortItems, vibesFromPersonality, tripSummary, type Item, type Trip} from '../utils';

function ItemSheet({trip, item, day, onClose}: {trip: Trip; item: Item | null; day: number; onClose: () => void}) {
  const {createItem, updateItem, deleteItem, reload, mutating} = useData();
  const [title, setTitle] = useState(item?.title ?? '');
  const [d, setD] = useState(String(item?.day ?? day));
  const [time, setTime] = useState(item?.time ?? 'Morning');
  const [category, setCategory] = useState(item?.category ?? 'Spot');
  const [cost, setCost] = useState(String(item?.cost ?? ''));
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [confirm, setConfirm] = useState(false);
  const [who] = useState(() => localStorage.getItem('roamie.name') || 'Traveler');

  const save = async () => {
    const fields: any = {
      Title: title.trim(), Day: parseInt(d, 10), 'Time of day': time, Category: category,
      Cost: Number(cost) || 0, Notes: notes, 'Added by': item ? item.addedBy || who : who,
    };
    const ok = item ? await updateItem(item.id, fields) : await createItem({...fields, Trip: [trip.id]});
    if (ok) { await reload(); onClose(); }
  };
  const remove = async () => {
    if (!item) return;
    const ok = await deleteItem(item.id);
    if (ok) { await reload(); onClose(); }
  };
  const dayCount = Math.max(trip.days, item?.day ?? 1);

  return (
    <Sheet title={item ? 'Edit stop' : 'Add a stop'} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <Field label="What is it?"><input className={inputCls} value={title} onChange={(e: any) => setTitle(e.target.value)} placeholder="Dinner at a family-run tavern" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Day" value={d} onChange={setD} options={Array.from({length: dayCount}, (_, i) => ({value: String(i + 1), label: `Day ${i + 1}`}))} />
          <SelectField label="Time" value={time} onChange={setTime} options={TIME_ORDER} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Type" value={category} onChange={setCategory} options={CATEGORIES} />
          <Field label="Cost for the group"><input type="number" min={0} inputMode="numeric" className={inputCls} value={cost} onChange={(e: any) => setCost(e.target.value)} placeholder="$0" /></Field>
        </div>
        <Field label="Notes"><textarea className={inputCls + ' min-h-[112px] rounded py-4'} value={notes} onChange={(e: any) => setNotes(e.target.value)} placeholder="Meeting point, booking link, who is bringing what" /></Field>
        <button className={primaryBtn} onClick={save} disabled={!title.trim() || mutating}>{item ? 'Save changes' : 'Add to itinerary'}</button>
        {item && !confirm && <button className={secondaryBtn} onClick={() => setConfirm(true)}>Remove stop</button>}
        {item && confirm && (
          <div className="flex gap-3">
            <button className={secondaryBtn + ' flex-1'} onClick={() => setConfirm(false)}>Keep it</button>
            <button className={primaryBtn + ' flex-1'} onClick={remove} disabled={mutating}>Remove</button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

function DaySuggestions({trip, day, usedTitles, dayItems}: {trip: Trip; day: number; usedTitles: string[]; dayItems: Item[]}) {
  const {recs, createItem, reload, mutating} = useData();
  const vibes = vibesFromPersonality(trip.personality);
  const pool = recs
    .filter((r) => r.area.toLowerCase() === trip.area.toLowerCase() && (!trip.season || r.seasons.includes(trip.season)) && !usedTitles.includes(r.name) && (r.category === 'Spot' || r.category === 'Food'))
    .sort((a, b) => b.vibes.filter((v) => vibes.includes(v)).length - a.vibes.filter((v) => vibes.includes(v)).length);
  const [pickId, setPickId] = useState('');
  const [time, setTime] = useState('');
  if (!pool.length) return null;
  const chosen = pool.find((r) => r.id === pickId) || null;
  const free = TIME_ORDER.filter((t) => !dayItems.some((i) => i.time === t));
  const defaultTime = chosen ? (chosen.category === 'Food' ? 'Afternoon' : 'Morning') : 'Morning';
  const when = time || (free.includes(defaultTime) ? defaultTime : free[0] || defaultTime);
  const add = async () => {
    if (!chosen) return;
    const who = localStorage.getItem('roamie.name') || 'Traveler';
    const ok = await createItem({Title: chosen.name, Trip: [trip.id], Day: day, 'Time of day': when, Category: chosen.category, Notes: chosen.desc, Cost: chosen.cost * Math.max(1, trip.count), 'Added by': who});
    if (ok) { setPickId(''); setTime(''); await reload(); }
  };
  return (
    <div className="rounded bg-surfaceAlt p-6">
      <h3 className="text-2xl font-semibold">Suggestions for Day {day}</h3>
      <div className="mt-4 flex flex-col gap-4">
        <SelectField hideLabel label={`Suggestion for Day ${day}`} value={pickId} onChange={setPickId} options={[{value: '', label: 'Choose a suggestion'}, ...pool.map((r) => ({value: r.id, label: `${r.category === 'Food' ? 'Eat' : 'Do'}: ${r.name} (${money(r.cost)})`}))]} />
        {chosen && (
          <>
            <p className="max-w-prose text-lg leading-relaxed text-foregroundMuted">{chosen.desc} {chosen.getting}</p>
            <SelectField label="Time of day" value={when} onChange={setTime} options={TIME_ORDER} />
            <button className={primaryBtn} onClick={add} disabled={mutating}>Add to Day {day}</button>
          </>
        )}
      </div>
    </div>
  );
}

export function Itinerary({trip}: {trip: Trip}) {
  const {items, travelers, tables, updateTrip, reload, mutating} = useData();
  const addDay = async () => {
    const ok = await updateTrip(trip.id, {Days: maxDay + 1});
    if (ok) await reload();
  };
  const [editing, setEditing] = useState<{item: Item | null; day: number} | null>(null);
  const [copied, setCopied] = useState(false);
  const mine = sortItems(items.filter((i) => i.tripIds.includes(trip.id)));
  const people = travelers.filter((t) => t.tripIds.includes(trip.id));
  const maxDay = Math.max(trip.days, ...mine.map((i) => i.day), 1);
  const total = mine.reduce((s, i) => s + i.cost, 0);

  const share = () => {
    setCopied(copyText(tripSummary(trip, mine, people)));
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="flex flex-col gap-10">
      <section className={cardCls}>
        <h1 className="font-display text-4xl font-semibold leading-tight"><Val record={trip.rec} field="Name" /></h1>
        <p className="mt-3 text-xl text-foregroundMuted">
          <Val record={trip.rec} field="Area" />, {trip.season.toLowerCase()} · {trip.days} days · {Math.max(trip.count, people.length)} travelers
        </p>
        {trip.personality && <p className="mt-4"><Pill><Val record={trip.rec} field="Travel personality" /></Pill></p>}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-base text-foregroundMuted">Planned cost</p>
            <p className="font-display text-4xl font-semibold">
              <Agg value={total} display={money(total)} records={mine.map((i) => i.rec)} table={tables.items} fields={['Cost']} label="Planned itinerary cost" />
            </p>
          </div>
          <button className={secondaryBtn} onClick={share}>{copied ? 'Copied to clipboard' : 'Share itinerary'}</button>
        </div>
      </section>

      {trip.getThere && (
        <section className={cardCls} aria-labelledby="getthere">
          <h2 id="getthere" className="text-2xl font-semibold">How to get there</h2>
          <p className="mt-3 max-w-prose whitespace-pre-line text-lg leading-relaxed"><Val record={trip.rec} field="How to get there" /></p>
        </section>
      )}

      {Array.from({length: maxDay}, (_, i) => i + 1).map((d) => {
        const day = mine.filter((x) => x.day === d);
        return (
          <section key={d} aria-labelledby={`day-${d}`}>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 id={`day-${d}`} className="font-display text-3xl font-semibold">Day {d}</h2>
              <button className={secondaryBtn} onClick={() => setEditing({item: null, day: d})}>Add stop</button>
            </div>
            {day.length === 0 && <p className="mb-4 text-lg text-foregroundMuted">Nothing planned yet.</p>}
            <ul className="flex flex-col gap-4">
              {day.map((it) => (
                <li key={it.id} className="rounded bg-surface p-6 shadow-md">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-base text-foregroundMuted">{it.time} · {it.category}</p>
                      <p className="mt-1 text-2xl font-semibold leading-snug"><Val record={it.rec} field="Title" /></p>
                    </div>
                    <p className="shrink-0 text-xl font-semibold tabular-nums"><Val record={it.rec} field="Cost" format={() => money(it.cost)} /></p>
                  </div>
                  {it.notes && <p className="mt-3 max-w-prose text-lg leading-relaxed text-foregroundMuted"><Val record={it.rec} field="Notes" /></p>}
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <p className="text-base text-foregroundMuted">Added by {it.addedBy || 'a traveler'}</p>
                    <button className={secondaryBtn} onClick={() => setEditing({item: it, day: it.day})}>Edit</button>
                  </div>
                </li>
              ))}
            </ul>
            {(day.length === 0 || d === maxDay) && <DaySuggestions trip={trip} day={d} usedTitles={mine.map((x) => x.title)} dayItems={day} />}
          </section>
        );
      })}
      <button className={primaryBtn} onClick={addDay} disabled={mutating}>Add day {maxDay + 1}</button>
      {editing && <ItemSheet trip={trip} item={editing.item} day={editing.day} onClose={() => setEditing(null)} />}
    </div>
  );
}
