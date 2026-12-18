import React, {useState} from 'react';
import {useData} from './DataContext';
import {Field, SelectField, Val, cardCls, inputCls, primaryBtn, secondaryBtn} from './ui';
import {copyText, sortItems, tripSummary, type Trip} from '../utils';

export function Group({trip, me, onLeave}: {trip: Trip; me: string; onLeave: () => void}) {
  const {travelers, items, createTraveler, deleteTraveler, updateTrip, reload, mutating} = useData();
  const people = travelers.filter((t) => t.tripIds.includes(trip.id));
  const mine = items.filter((i) => i.tripIds.includes(trip.id));
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [copied, setCopied] = useState('');
  const open = Math.max(0, trip.count - people.length);

  const flash = (k: string, text: string) => {
    if (copyText(text)) { setCopied(k); setTimeout(() => setCopied(''), 2500); }
  };
  const add = async () => {
    const ok = await createTraveler({Name: name.trim(), Contact: contact.trim(), Role: 'Traveler', Trip: [trip.id]});
    if (ok) { setName(''); setContact(''); await reload(); }
  };
  const remove = async (id: string) => { const ok = await deleteTraveler(id); if (ok) await reload(); };
  const setCount = async (v: string) => { const ok = await updateTrip(trip.id, {'Travelers count': parseInt(v, 10)}); if (ok) await reload(); };

  return (
    <div className="flex flex-col gap-10">
      <section className={cardCls} aria-labelledby="share-h">
        <h1 id="share-h" className="font-display text-4xl font-semibold leading-tight">Share this trip</h1>
        <p className="mt-2 text-xl text-foregroundMuted">Friends who enter this code in Roamie can see and edit the itinerary.</p>
        <p className="mt-6 font-display text-6xl font-semibold tracking-tight"><Val record={trip.rec} field="Join code" /></p>
        <div className="mt-6 flex flex-col gap-3">
          <button className={primaryBtn} onClick={() => flash('code', `Join my trip "${trip.name}" in Roamie with code ${trip.code}`)}>{copied === 'code' ? 'Invite copied' : 'Copy invite'}</button>
          <button className={secondaryBtn} onClick={() => flash('plan', tripSummary(trip, sortItems(mine), people))}>{copied === 'plan' ? 'Itinerary copied' : 'Copy itinerary as text'}</button>
        </div>
      </section>

      <section aria-labelledby="people-h">
        <h2 id="people-h" className="mb-4 font-display text-3xl font-semibold">Travelers</h2>
        <SelectField label="How many people" value={String(Math.max(trip.count, 1))} onChange={setCount} options={Array.from({length: 12}, (_, i) => ({value: String(i + 1), label: `${i + 1} ${i === 0 ? 'person' : 'people'}`}))} />
        {open > 0 && <p className="mt-3 text-lg text-foregroundMuted">{open} more {open === 1 ? 'spot' : 'spots'} to fill. Add a friend below or share the code.</p>}
        <ul className="mt-5 flex flex-col gap-4">
          {people.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 rounded bg-surface p-6 shadow-md">
              <div className="min-w-0">
                <p className="text-2xl font-semibold"><Val record={p.rec} field="Name" />{p.name.toLowerCase() === me.toLowerCase() && <span className="ml-2 text-lg font-normal text-foregroundMuted">(you)</span>}</p>
                <p className="truncate text-lg text-foregroundMuted" title={p.contact}>{p.role}{p.contact ? ` · ${p.contact}` : ''}</p>
              </div>
              {p.role !== 'Organizer' && <button className={secondaryBtn} aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} disabled={mutating}>Remove</button>}
            </li>
          ))}
        </ul>
      </section>

      <section className={cardCls} aria-labelledby="add-h">
        <h2 id="add-h" className="font-display text-3xl font-semibold">Add a friend</h2>
        <div className="mt-5 flex flex-col gap-5">
          <Field label="Name"><input className={inputCls} value={name} onChange={(e: any) => setName(e.target.value)} placeholder="Name" /></Field>
          <Field label="Email or phone"><input className={inputCls} value={contact} onChange={(e: any) => setContact(e.target.value)} placeholder="Email or phone" /></Field>
          <button className={primaryBtn} onClick={add} disabled={!name.trim() || mutating}>Add friend</button>
        </div>
      </section>

      <button className={secondaryBtn} onClick={onLeave}>Leave this trip on this device</button>
    </div>
  );
}
